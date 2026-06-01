from datetime import datetime
from pydantic import BaseModel, EmailStr


class UserRegister(BaseModel):
    username: str
    email: EmailStr
    password: str


class UserLogin(BaseModel):
    username: str
    password: str


class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    created_at: datetime

    model_config = {"from_attributes": True}


class Token(BaseModel):
    access_token: str
    token_type: str


class DocumentCreate(BaseModel):
    title: str = "Untitled"
    content: str = ""


class DocumentUpdate(BaseModel):
    title: str | None = None
    content: str | None = None
    editor_role: str | None = None  # "manual", "structural_edit", "line_edit", "continue"


class DocumentResponse(BaseModel):
    id: int
    title: str
    content: str
    user_id: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class DocumentListItem(BaseModel):
    id: int
    title: str
    updated_at: datetime

    model_config = {"from_attributes": True}


class AIRequest(BaseModel):
    text: str
    operation: str  # polish, continue, summarize, generate_title
    context: str | None = None


class AIResponse(BaseModel):
    result: str
    operation: str


class UserSettingsUpdate(BaseModel):
    ai_provider: str | None = None
    ai_base_url: str | None = None
    ai_model: str | None = None
    ai_api_key: str | None = None


class UserSettingsResponse(BaseModel):
    ai_provider: str
    ai_base_url: str
    ai_model: str
    ai_api_key: str

    model_config = {"from_attributes": True}


class RevisionListItem(BaseModel):
    id: int
    document_id: int
    user_id: int
    username: str = ""
    editor_role: str
    summary: str
    created_at: datetime

    model_config = {"from_attributes": True}


class DocumentMemberAdd(BaseModel):
    username: str
    role: str = "editor"  # editor or viewer


class DocumentMemberResponse(BaseModel):
    id: int
    document_id: int
    user_id: int
    username: str = ""
    role: str
    added_at: datetime

    model_config = {"from_attributes": True}


class RevisionResponse(BaseModel):
    id: int
    document_id: int
    user_id: int
    username: str = ""
    editor_role: str
    content: str
    summary: str
    created_at: datetime

    model_config = {"from_attributes": True}


class PipelineRequest(BaseModel):
    text: str
    context: str | None = None


class PipelineResponse(BaseModel):
    structural_edit: str
    line_edit: str
    copy_review: str
    generate_title: str
