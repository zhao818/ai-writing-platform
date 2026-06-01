module.exports = {
  apps: [
    {
      name: "writer",
      script: "main.py",
      cwd: "/home/zhaotianbing/ai-writing-platform/backend",
      interpreter: "/home/zhaotianbing/ai-writing-platform/backend/venv/bin/python",
      env: {
        PORT: "8011",
        SECRET_KEY: "change-me-to-a-random-string-at-least-32-chars",
        ALGORITHM: "HS256",
        ACCESS_TOKEN_EXPIRE_MINUTES: "1440",
        DATABASE_URL: "sqlite:////home/zhaotianbing/ai-writing-platform/backend/writing_platform.db",

        // 本地模型 (qwen3.5-2b via llama-cpp, OpenAI 兼容)
        AI_PROVIDER: "openai",
        AI_BASE_URL: "http://127.0.0.1:8080",
        AI_MODEL: "qwen3.5-2b-q8_0.gguf",
        AI_API_KEY: "local",

        // DeepSeek 远程 (如要切换, 改 AI_PROVIDER 为 "anthropic", AI_BASE_URL 为 "https://api.deepseek.com/anthropic", AI_MODEL 为 "deepseek-v4-pro")
      },
      autorestart: true,
      watch: false,
    },
  ],
};
