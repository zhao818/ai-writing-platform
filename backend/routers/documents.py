from datetime import datetime, timezone, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import User, Document, Revision, DocumentMember
from schemas import (
    DocumentCreate, DocumentUpdate, DocumentResponse, DocumentListItem,
    RevisionListItem, RevisionResponse,
    DocumentMemberAdd, DocumentMemberResponse,
)
from auth import get_current_user

router = APIRouter(prefix="/api/documents", tags=["documents"])


ROLE_LABELS = {
    "manual": "手动编辑",
    "structural_edit": "结构架构",
    "line_edit": "深度润色",
    "copy_review": "终审核校",
    "continue": "续写",
}


def _get_member(doc_id: int, user_id: int, db: Session):
    return db.query(DocumentMember).filter(
        DocumentMember.document_id == doc_id,
        DocumentMember.user_id == user_id,
    ).first()


def _require_read(doc, current_user, db: Session):
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    if doc.user_id == current_user.id:
        return
    m = _get_member(doc.id, current_user.id, db)
    if not m:
        raise HTTPException(status_code=403, detail="Access denied")


def _require_write(doc, current_user, db: Session):
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    if doc.user_id == current_user.id:
        return
    m = _get_member(doc.id, current_user.id, db)
    if not m or m.role == "viewer":
        raise HTTPException(status_code=403, detail="Access denied")


def _require_owner(doc, current_user):
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    if doc.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only the owner can manage members")


def _create_revision(doc_id: int, user_id: int, content: str, role: str, db: Session):
    cutoff = datetime.now(timezone.utc) - timedelta(minutes=3)
    recent = (
        db.query(Revision)
        .filter(
            Revision.document_id == doc_id,
            Revision.user_id == user_id,
            Revision.editor_role == role,
            Revision.created_at >= cutoff,
        )
        .first()
    )
    if recent:
        recent.content = content
        recent.created_at = datetime.now(timezone.utc)
        db.commit()
        return recent

    summary = ROLE_LABELS.get(role, role)
    rev = Revision(
        document_id=doc_id,
        user_id=user_id,
        editor_role=role,
        content=content,
        summary=summary,
    )
    db.add(rev)
    db.commit()
    db.refresh(rev)
    return rev


# --- Document CRUD ---

@router.get("/", response_model=list[DocumentListItem])
def list_documents(
    skip: int = 0,
    limit: int = 50,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    owned = db.query(Document).filter(Document.user_id == current_user.id)
    shared_ids = (
        db.query(DocumentMember.document_id)
        .filter(DocumentMember.user_id == current_user.id)
        .subquery()
    )
    shared = db.query(Document).filter(Document.id.in_(shared_ids))
    docs = owned.union(shared).order_by(Document.updated_at.desc()).offset(skip).limit(limit).all()
    return docs


@router.post("/", response_model=DocumentResponse)
def create_document(
    data: DocumentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = Document(title=data.title, content=data.content, user_id=current_user.id)
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return doc


@router.get("/{doc_id}", response_model=DocumentResponse)
def get_document(
    doc_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    _require_read(doc, current_user, db)
    return doc


@router.put("/{doc_id}", response_model=DocumentResponse)
def update_document(
    doc_id: int,
    data: DocumentUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    _require_write(doc, current_user, db)

    content_changed = False
    if data.title is not None:
        doc.title = data.title
    if data.content is not None and data.content != doc.content:
        content_changed = True
        doc.content = data.content

    db.commit()
    db.refresh(doc)

    if content_changed:
        role = data.editor_role or "manual"
        _create_revision(doc.id, current_user.id, doc.content, role, db)

    return doc


@router.delete("/{doc_id}")
def delete_document(
    doc_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    _require_owner(doc, current_user)
    db.delete(doc)
    db.commit()
    return {"ok": True}


# --- Revision endpoints ---

@router.get("/{doc_id}/revisions", response_model=list[RevisionListItem])
def list_revisions(
    doc_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    _require_read(doc, current_user, db)

    revs = (
        db.query(Revision)
        .filter(Revision.document_id == doc_id)
        .order_by(Revision.created_at.desc())
        .all()
    )
    return [
        RevisionListItem(
            id=r.id, document_id=r.document_id, user_id=r.user_id,
            username=r.user.username if r.user else "",
            editor_role=r.editor_role, summary=r.summary,
            created_at=r.created_at,
        )
        for r in revs
    ]


@router.get("/{doc_id}/revisions/{rev_id}", response_model=RevisionResponse)
def get_revision(
    doc_id: int, rev_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    _require_read(doc, current_user, db)

    rev = db.query(Revision).filter(Revision.id == rev_id, Revision.document_id == doc_id).first()
    if not rev:
        raise HTTPException(status_code=404, detail="Revision not found")

    return RevisionResponse(
        id=rev.id, document_id=rev.document_id, user_id=rev.user_id,
        username=rev.user.username if rev.user else "",
        editor_role=rev.editor_role, content=rev.content,
        summary=rev.summary, created_at=rev.created_at,
    )


# --- Member / Collaboration endpoints ---

@router.get("/{doc_id}/members", response_model=list[DocumentMemberResponse])
def list_members(
    doc_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    _require_read(doc, current_user, db)

    # Always include owner as first entry
    owner = DocumentMemberResponse(
        id=0, document_id=doc_id, user_id=doc.user_id,
        username=doc.owner.username if doc.owner else "",
        role="owner", added_at=doc.created_at,
    )
    members = [owner]
    for m in db.query(DocumentMember).filter(DocumentMember.document_id == doc_id).all():
        members.append(DocumentMemberResponse(
            id=m.id, document_id=m.document_id, user_id=m.user_id,
            username=m.user.username if m.user else "",
            role=m.role, added_at=m.added_at,
        ))
    return members


@router.post("/{doc_id}/members", response_model=DocumentMemberResponse)
def add_member(
    doc_id: int,
    data: DocumentMemberAdd,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    _require_owner(doc, current_user)

    target = db.query(User).filter(User.username == data.username).first()
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
    if target.id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot add yourself as member")

    existing = db.query(DocumentMember).filter(
        DocumentMember.document_id == doc_id,
        DocumentMember.user_id == target.id,
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="User is already a member")

    m = DocumentMember(document_id=doc_id, user_id=target.id, role=data.role)
    db.add(m)
    db.commit()
    db.refresh(m)

    return DocumentMemberResponse(
        id=m.id, document_id=m.document_id, user_id=m.user_id,
        username=target.username, role=m.role, added_at=m.added_at,
    )


@router.delete("/{doc_id}/members/{member_id}")
def remove_member(
    doc_id: int, member_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    _require_owner(doc, current_user)

    m = db.query(DocumentMember).filter(
        DocumentMember.id == member_id,
        DocumentMember.document_id == doc_id,
    ).first()
    if not m:
        raise HTTPException(status_code=404, detail="Member not found")

    db.delete(m)
    db.commit()
    return {"ok": True}


# --- Contribution stats ---

@router.get("/{doc_id}/contributions")
def get_contributions(
    doc_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    _require_read(doc, current_user, db)

    revs = (
        db.query(Revision)
        .filter(Revision.document_id == doc_id)
        .order_by(Revision.created_at.asc())
        .all()
    )

    # Build contributor list from revisions + owner
    contributors = {}
    # Owner as original author
    owner_name = doc.owner.username if doc.owner else f"用户{doc.user_id}"
    contributors[doc.user_id] = {
        "user_id": doc.user_id,
        "username": owner_name,
        "roles": ["原作者"],
        "revisions": 0,
    }

    prev_content = ""
    for r in revs:
        uid = r.user_id
        if uid not in contributors:
            uname = r.user.username if r.user else f"用户{uid}"
            contributors[uid] = {
                "user_id": uid,
                "username": uname,
                "roles": [],
                "revisions": 0,
            }
        contributors[uid]["revisions"] += 1
        role_label = ROLE_LABELS.get(r.editor_role, r.editor_role)
        if role_label not in contributors[uid]["roles"]:
            contributors[uid]["roles"].append(role_label)

    return {
        "document_id": doc_id,
        "title": doc.title,
        "total_chars": len(doc.content),
        "total_revisions": len(revs),
        "contributors": sorted(
            contributors.values(),
            key=lambda x: x["revisions"],
            reverse=True,
        ),
        "created_at": doc.created_at.isoformat() if doc.created_at else "",
        "updated_at": doc.updated_at.isoformat() if doc.updated_at else "",
    }
