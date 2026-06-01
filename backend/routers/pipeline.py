import os
import asyncio
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from schemas import PipelineRequest, PipelineResponse
from auth import get_current_user
from database import get_db
from models import User
from routers.ai import SYSTEM_PROMPTS, _resolve_config

router = APIRouter(prefix="/api/pipeline", tags=["pipeline"])

MAX_INPUT_CHARS = 12000


def _build_llm(cfg: tuple):
    """Map user AI config to CrewAI LLM."""
    from crewai import LLM

    provider, base_url, model, api_key = cfg
    base = (base_url or "").lower()

    if provider == "anthropic":
        return LLM(model=f"anthropic/{model}", api_key=api_key)

    # Detect provider prefix from base_url
    if "api.deepseek.com" in base:
        return LLM(model=f"deepseek/{model}", base_url=base_url.rstrip("/"), api_key=api_key)

    if "openrouter.ai" in base:
        return LLM(model=f"openrouter/{model}", base_url=base_url.rstrip("/"), api_key=api_key)

    if "localhost" in base or "127.0.0.1" in base:
        return LLM(model=f"ollama_chat/{model}", base_url=base_url.rstrip("/"), api_key=api_key or "ollama")

    # For DashScope, custom OpenAI-compatible endpoints, and generic OpenAI:
    # Use hosted_vllm provider which supports arbitrary model names + custom base_url
    final_base = base_url.rstrip("/") if base_url else "https://api.openai.com/v1"
    return LLM(model=f"hosted_vllm/{model}", base_url=final_base, api_key=api_key)


def _run_pipeline(text: str, context: str | None, cfg: tuple) -> dict:
    """Run the 4-stage editorial pipeline with CrewAI. Blocking — run in thread."""
    from crewai import Agent, Task, Crew, Process

    llm = _build_llm(cfg)

    user_message = text
    if context:
        user_message = f"用户补充指令：{context}\n\n原文：\n{text}"

    # --- Stage 1: Structural Edit ---
    structural_agent = Agent(
        role="结构架构编辑",
        goal="深度分析文章结构，识别核心论点、逻辑断层、节奏问题，输出结构优化版全文。",
        backstory=SYSTEM_PROMPTS["structural_edit"],
        llm=llm,
        verbose=False,
    )

    structural_task = Task(
        description=(
            f"请对以下文本进行结构编辑分析。\n\n"
            f"文本内容：\n{user_message}\n\n"
            f"请完整输出结构评级、核心诊断、调整方案，并在最后用「## 结构优化版」标题输出优化后的全文。"
        ),
        expected_output="包含结构评级、核心诊断、调整方案和「## 结构优化版」全文的完整报告。",
        agent=structural_agent,
    )

    # --- Stage 2: Line Edit ---
    line_agent = Agent(
        role="文字编辑",
        goal="逐行逐句打磨文字，优化节奏、删除冗余、增补过渡，保留作者原声。",
        backstory=SYSTEM_PROMPTS["line_edit"],
        llm=llm,
        verbose=False,
    )

    line_task = Task(
        description=(
            f"请对上一阶段输出的文本进行逐行润色。\n\n"
            f"重要：找到上一阶段输出中的「## 结构优化版」部分，只对该部分进行润色。如果找不到，则润色原文。\n"
            f"输出修改摘要、关键修改说明，并在最后用「## 润色后全文」输出润色后的完整文本。"
        ),
        expected_output="包含修改摘要、关键修改说明和「## 润色后全文」的完整润色报告。",
        agent=line_agent,
        context=[structural_task],
    )

    # --- Stage 3: Copy Review ---
    review_agent = Agent(
        role="终审编辑",
        goal="对润色后的稿件进行最终审核，检查事实、术语、风格、敏感内容。",
        backstory=SYSTEM_PROMPTS["copy_review"],
        llm=llm,
        verbose=False,
    )

    review_task = Task(
        description=(
            f"请对上一阶段输出的文本进行终审核校。\n\n"
            f"重要：找到上一阶段输出中的「## 润色后全文」部分，只对该部分进行审核。如果找不到，则审核上一阶段的全部输出。\n"
            f"输出审核结论（✅/⚠️/❌）、文章亮点、问题清单（严重/一般/建议）、终审意见。"
        ),
        expected_output="包含审核结论、亮点、问题清单和终审意见的完整审核报告。",
        agent=review_agent,
        context=[line_task],
    )

    # --- Stage 4: Generate Titles ---
    title_agent = Agent(
        role="标题编辑",
        goal="基于终审后的稿件，生成5个准确、简洁、有吸引力的标题。",
        backstory=SYSTEM_PROMPTS["generate_title"],
        llm=llm,
        verbose=False,
    )

    title_task = Task(
        description=(
            f"请基于上一阶段终审编辑审核的稿件内容，生成5个标题建议。\n\n"
            f"重要：关注终审审核的那篇稿件，基于其核心内容生成标题。\n"
            f"输出恰好5个标题，每行一个，不要编号，每个标题后括号标注策略类型。\n"
            f"标题必须准确反映文章内容，不标题党。"
        ),
        expected_output="5个标题建议，每行一个，各自标注策略类型。",
        agent=title_agent,
        context=[review_task],
    )

    crew = Crew(
        agents=[structural_agent, line_agent, review_agent, title_agent],
        tasks=[structural_task, line_task, review_task, title_task],
        process=Process.sequential,
        verbose=False,
    )

    crew.kickoff()

    import re

    def _clean(text: str) -> str:
        """Strip <think> blocks from local-model output."""
        return re.sub(r"<\s*think\s*>.*?<\s*/\s*think\s*>", "", text, flags=re.DOTALL).strip()

    return {
        "structural_edit": _clean(str(structural_task.output.raw)) if structural_task.output else "",
        "line_edit": _clean(str(line_task.output.raw)) if line_task.output else "",
        "copy_review": _clean(str(review_task.output.raw)) if review_task.output else "",
        "generate_title": _clean(str(title_task.output.raw)) if title_task.output else "",
    }


@router.post("/run", response_model=PipelineResponse)
async def run_pipeline(
    data: PipelineRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not data.text.strip():
        raise HTTPException(status_code=400, detail="文本内容不能为空")

    cfg = _resolve_config(current_user.id, db)
    if not cfg[3]:
        raise HTTPException(status_code=500, detail="请先在设置中配置 AI API")

    text = data.text
    if len(text) > MAX_INPUT_CHARS:
        text = text[:MAX_INPUT_CHARS] + "\n\n[注意：文档过长，已截断至前 12000 字符]"

    try:
        results = await asyncio.to_thread(_run_pipeline, text, data.context, cfg)
    except ImportError:
        raise HTTPException(status_code=500, detail="CrewAI 未安装，请联系管理员")
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"流水线执行失败: {str(e) or type(e).__name__}")

    return PipelineResponse(
        structural_edit=results["structural_edit"],
        line_edit=results["line_edit"],
        copy_review=results["copy_review"],
        generate_title=results["generate_title"],
    )
