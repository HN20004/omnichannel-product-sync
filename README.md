# Omnichannel Product Sync Engine

A full-stack product catalog management and synchronization platform designed to manage, validate, and publish products across multiple sales channels, including marketplaces, online stores, and messaging-based commerce platforms.

The system provides channel-specific business rule validation, bulk product import, publication management, synchronization tracking, and detailed error reporting through a centralized dashboard.

## 🏛️ Architecture Overview

The project follows a decoupled architecture with a **FastAPI backend** responsible for business logic, validation, persistence, and publishing workflows, and a **React frontend** responsible for catalog management and operational visibility.

```text
omnichannel-product-sync/
│
├── backend/
│   ├── app/
│   │   ├── database.py              # Database configuration and sessions
│   │   ├── models.py                # SQLAlchemy ORM models
│   │   ├── schemas.py               # Pydantic request/response schemas
│   │   ├── routers/
│   │   │   ├── products.py          # Product CRUD and import endpoints
│   │   │   ├── channels.py          # Channel management endpoints
│   │   │   └── publish.py           # Publishing and synchronization APIs
│   │   └── services/
│   │       ├── product_rules.py     # Channel-specific validation engine
│   │       └── publish_service.py   # Publishing orchestration and logging
│   │
│   ├── tests/                       # Unit and integration tests
│   └── requirements.txt
│
└── frontend/
    ├── src/
    │   ├── api/                     # Axios API clients
    │   ├── components/              # Reusable UI components
    │   ├── features/
    │   │   ├── products/             # Product management and import UI
    │   │   └── channels/             # Channel configuration and management
    │   ├── types/                   # TypeScript domain definitions
    │   └── App.tsx                  # Main dashboard
    │
    └── package.json
```

## ⚡ Tech Stack

**Backend**
- Python 3.10+
- FastAPI
- SQLAlchemy
- SQLite
- Pydantic
- Pytest

**Frontend**
- React
- TypeScript
- Vite
- Tailwind CSS
- Axios
- Lucide Icons

**Architecture & Design**
- Feature-driven frontend architecture
- Service-oriented backend architecture
- RESTful API design
- Centralized business rule validation
- Separation of business logic and HTTP routing

---

## ✨ Key Features

### 1. Centralized Product Management
- Create, update, and manage products from a unified dashboard.
- Track product prices, stock quantities, categories, and descriptions.
- Maintain publication states across multiple sales channels.

### 2. Channel-Specific Rule Engine
Each sales channel can have its own business constraints and validation rules.

The validation engine checks product eligibility before publication, including:
- Required product information.
- Minimum description length.
- Stock availability.
- Channel-specific pricing rules and markup percentages.

Validation results help identify exactly why a product cannot be published to a particular channel.

### 3. Multi-Channel Publishing & Synchronization
- Publish products to individual channels.
- Perform bulk publishing operations.
- Synchronize existing publications when product information changes.
- Track publication states and synchronization errors.
- Distinguish between unpublished products and products requiring synchronization.

### 4. Flexible CSV / Excel / JSON Import
Import product catalogs through a structured ingestion workflow.

- Upload product files.
- Preview imported records before committing changes.
- Map and normalize incoming column names.
- Validate product data before database insertion.
- Review import errors before confirmation.

The import workflow is designed to reduce dependency on a single rigid CSV template.

### 5. Channel Management
- Create and configure sales channels.
- Enable or disable channels.
- Configure channel-specific markup percentages.
- Define minimum description length requirements.
- Manage channel availability centrally.

### 6. Publication Status & Audit Logs
Monitor publishing operations through detailed status tracking.

Publication states include:
- `pending`
- `synced`
- `failed`
- `out_of_sync`

The system also maintains publication logs containing operation results and error information, providing visibility into synchronization history and failures.

---

## 🚀 Getting Started

### Prerequisites

Make sure you have the following installed:

- Python 3.10+
- Node.js 18+
- npm

### 1. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate it:

**Windows (PowerShell):**

```powershell
.\venv\Scripts\Activate.ps1
```

**Linux / macOS:**

```bash
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the development server:

```bash
uvicorn app.main:app --reload --port 8000
```

The backend will be available at:

- **API Base URL:** http://localhost:8000
- **Swagger Documentation:** http://localhost:8000/docs
- **ReDoc Documentation:** http://localhost:8000/redoc

### 2. Frontend Setup

Open a new terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

The dashboard will be available at:

http://localhost:5173

---

## 🧪 Running Tests

The backend includes automated tests for business rules, API endpoints, and publishing workflows.

Navigate to the backend directory and activate your virtual environment, then run:

```bash
pytest -v
```

---

## 🔄 Core Workflow

The typical product synchronization workflow consists of:

1. **Import or Create:** Add products individually or import an existing catalog.
2. **Preview & Validate:** Review imported data and identify invalid records.
3. **Configure Channels:** Define channel-specific publishing requirements.
4. **Publish:** Publish eligible products to selected channels.
5. **Monitor:** Track publication status and review failures.
6. **Synchronize:** Update existing channel publications when product information changes.

---

## 📌 Project Goals

The primary goal of this project is to demonstrate a practical approach to multi-channel catalog management, combining:

- Extensible business rule validation.
- Reliable product data ingestion.
- Centralized publishing orchestration.
- Synchronization state management.
- Transparent error handling and auditability.

