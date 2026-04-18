# Enterprise Offline-First Shop Management Application

## 📌 Overview
This project is an **Offline-First Point of Sale (POS) and Shop Management web application**, built to ensure uninterrupted business operations regardless of internet connectivity. 

Sales teams and shop managers can record transactions, manage stock, and check product catalogs natively in the browser. Using a robust local-first architecture, all operations are processed instantly using IndexedDB and then automatically synchronized in the background to a Supabase cloud database when an internet connection is established.

## ✨ Key Features & Recent Updates

- **Offline-First Resilience**: Full read/write capabilities via Dexie.js (IndexedDB), with background synchronization to Supabase when online.
- **Manual Sync Controls**: Dashboard includes a manual Sync button for on-demand cloud synchronization.
- **Product Management**: 
  - Full CRUD functionality (Add, Edit, Delete).
  - External Image URL support (imgbb) to keep the local database lightweight.
  - Relational Category and Subcategory taxonomy using strict foreign key IDs and Searchable Comboboxes.
  - Safe deletion workflow (requires clearing inventory before deletion if stock or sales exist).
- **Stock Management**: Track inventory levels, update stock, and edit product details seamlessly directly from the stock view.
- **Sales & Checkout**: Seamless point-of-sale interface optimized for speed and accuracy.
- **Localization**: Currency formatting is fully standardized to Indian Rupees (INR).
- **Modular UI Architecture**: Built with Shadcn UI and custom components (like Comboboxes) located in feature-specific directories.
- **AI-Assisted Development**: Standardized `.cursor/rules` configured for frontend, API, performance, security, and UX architectural consistency.

## 🏗 Architecture

The application implements a Local-First/Offline-First synchronization pattern. The single point of truth for the UI is always the local IndexedDB, providing sub-millisecond response times and zero dependency on network state.

```mermaid
graph TD
    subgraph Frontend [Next.js Web Application]
        UI([React UI / Pages])
        Services([Business Services\nSales, Stock, Products])
        
        subgraph LocalStorage [Offline Storage layer]
            Dexie[(Dexie IndexedDB)]
            SyncQueue[(Local Sync Queue)]
        end
        
        SyncEngine[[Background Sync Engine]]
        
        UI -->|Interacts via| Services
        Services -->|Reads / Writes| Dexie
        Services -->|Queues Mutations| SyncQueue
        
        SyncQueue -.-> |Polled / Watched by| SyncEngine
    end

    subgraph Cloud [Backend Infrastructure]
        Supabase[(Supabase PostgreSQL)]
    end

    SyncEngine -->|Pushes queued data upon reconnection| Supabase
    Supabase -->|Initial Pull / Continuous Sync| Dexie
```

### 🔄 The Sync Workflow 
1. **User Action**: The user records a sale or updates stock via the UI.
2. **Local Commit**: The respective Service (`salesService.ts` / `stockService.ts`) writes the data instantly to the Dexie local database. The UI updates immediately.
3. **Queueing**: Simultaneously, a synchronization instruction is pushed to the `sync_queue` table in IndexedDB.
4. **Internet Routing**:
   - **Offline**: The action remains safely in the `sync_queue`. The user notices absolutely no interruption.
   - **Online**: The `SyncEngine` fires, reads the `sync_queue`, and executes the corresponding `INSERT/UPDATE/DELETE` on Supabase. On success, the task is marked as `synced` and cleared from the queue.

## 🛠 Technology Stack

- **Framework**: [Next.js (App Router)](https://nextjs.org/) + [React 19](https://react.dev/)
- **Programming Language**: TypeScript
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
- **UI Components**: [Shadcn UI](https://ui.shadcn.com/) (`@base-ui/react`, Lucide Icons, Radix under the hood)
- **Local Database**: [Dexie.js](https://dexie.org/) (Wrapper around standard HTML5 IndexedDB)
- **Cloud Database / Auth**: [Supabase](https://supabase.com/) (PostgreSQL backend as a service)
- **PWA Capabilities**: `next-pwa` (Enables the web app to be installed locally to the user's OS and cached for offline loading)

## 📁 Directory Structure

```text
.cursor/
 └── rules/                      # AI Development rules (frontend, api, performance, etc.)
src/
 ├── app/                        # Next.js App Router
 │    ├── (dashboard)/           # Authenticated application core
 │    │    ├── dashboard/        # Main Overview and application stats
 │    │    ├── products/         # Product catalog and listings
 │    │    ├── sales/            # POS check-out interface
 │    │    └── stock/            # Inventory addition and tracking
 ├── components/                 # Reusable React components (Buttons, Inputs, Dialogs)
 │    ├── ui/                    # Automatically generated Shadcn UI components
 │    └── views/                 # Feature-specific modular components (e.g., products/)
 ├── core/                       # Core engine mechanics
 │    ├── db/                    # Dexie configuration (dexie.ts) and schema
 │    ├── sync/                  # The Background Sync Engine (syncEngine.ts)
 │    └── supabase/              # Supabase Client instantiation
 ├── lib/                        # Shared utilities (class grouping, error handling)
 └── services/                   # Controllers / Business Logic boundary
      ├── productService.ts      # Product retrieval rules
      ├── salesService.ts        # Checkout routing
      ├── stockService.ts        # Inventory mutations
      └── categoryService.ts     # Category and taxonomy management
```

## 🚀 Getting Started

### Prerequisites
- Node.js (v20+ recommended)
- A Supabase project
- Ensure you have configured your environment variables.

### Environment Setup
Create a `.env.local` file at the root of the project with your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-anon-key
```

### Database Initialization
Before running the application, you must set up the database schema in your Supabase project:

1.  Open your **Supabase Dashboard**.
2.  Navigate to the **SQL Editor**.
3.  Copy the contents of `supabase/schema.sql`.
4.  Paste it into the SQL Editor and click **Run**.

> [!NOTE]  
> The application uses a **local-first** approach. Data is stored in IndexedDB with a `sync_status` field. This field is automatically stripped by the `SyncEngine` before sending data to Supabase, keeping your cloud database schema simple and clean.

### Installation & Execution

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Start the Development Server**
   ```bash
   npm run dev
   ```

3. **Open the browser**
   Navigate to [http://localhost:3000](http://localhost:3000).

---

## 📈 Developer Best Practices

- **Never bypass Services**: Do not write to Dexie or Supabase directly from UI Components. Always route your requests via a controller in the `src/services/` directory. This ensures the action gets accurately logged to the `sync_queue`.
- **Handling Errors**: Since we process arbitrary errors from Dexie/Supabase, use our global `getErrorMessage` helper from `src/lib/utils.ts` in your catch blocks to guarantee a string UI output instead of arbitrary object stringness errors.
- **Client Components**: Because operations resolve purely client-side through local browser databases via Dexie, interactions that involve data retrieval will primarily expect `"use client"` layouts.
