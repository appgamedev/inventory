# AEP Ohio · Skydio Drone Inventory

Inventory tracker for AEP Ohio's Skydio drone equipment — drones, batteries, dual chargers, propellers, gimbals, NightSense modules and Starlink router kits — with a built-in barcode/QR scanner and a REST API ready for Microsoft Power Apps.

## Features
- **Scanner**: ZXing (WebAssembly) barcode engine for 1D barcodes (Code 128, Code 39, EAN/UPC, ITF, Codabar). Reads every barcode on a Skydio box label at once and picks the SERIAL (part number is saved too). Live camera with torch/zoom where supported, plus a 📷 Photo mode for hard-to-read labels. Any USB/Bluetooth handheld scanner also works. Modes: look up, check out −1, check in +1. Unknown codes can be added on the spot.
- **Device serial #**: each item has a box serial and a separate device serial (the unit inside the box), added when the box is opened; scanning either finds the item.
- **Inventory**: categories, quantities, low-stock alerts, status (Available, In Use, Charging, Maintenance, Damaged, Retired), location, serial number, battery charge cycles, assigned person.
- **Barcode labels**: every item gets a code (auto-generated `DRN-XXXXXX` if you don't scan one); print Code 128 labels per item or in bulk.
- **Upload CSV** (main screen): adds items from a CSV — the app's own export, the Microsoft Lists "Asset manager" export, or any sheet with Serial / Name / Category columns. Items already in the inventory (same serial) are skipped.
- **Activity log** of every check-in/out and edit, and **CSV export**.
- Installable on a phone home screen.

## Stack
Static `index.html` + Vercel serverless functions in `/api`. Data is stored as a private JSON file in a Vercel Blob store, with ETag-based conflict protection so simultaneous scans don't overwrite each other.

## Environment variables (Vercel)
| Name | Purpose |
|---|---|
| `BLOB_READ_WRITE_TOKEN` | Added automatically when the Blob store is connected to the project |
| `API_KEY` | For integrations (Power Apps custom connector) — send it in the `x-api-key` header. Also used to sign login tokens. |

## REST API
All endpoints accept/return JSON and require the `x-api-key` header.

| Method | Path | Description |
|---|---|---|
| GET | `/api/items?q=&category=&status=&lowStock=true` | List items |
| POST | `/api/items` | Create item |
| GET | `/api/items/{id or code}` | Get one item |
| PATCH / PUT | `/api/items/{id or code}` | Update fields |
| DELETE | `/api/items/{id or code}` | Delete item |
| POST | `/api/scan` `{code, action: lookup\|in\|out\|set\|status, quantity, status, by, note}` | Scan action |
| GET | `/api/activity?limit=100&itemId=` | Activity log |
| GET | `/api/swagger` | OpenAPI 2.0 definition (no key needed) |
| GET | `/api/health` | Storage check, returns item count only (no key needed) |

## Power Apps
1. Power Apps → **Custom connectors** → **New custom connector** → **Import an OpenAPI from URL** → `https://<your-site>/api/swagger`.
2. Security: **API Key**, parameter label `API Key`, name `x-api-key`, location **Header**.
3. Create a connection with your `API_KEY`, then add the connector to your app as a data source.
4. Example formulas:
   - Gallery items: `DroneInventory.ListItems()`
   - Barcode scanner control `OnScan`: `Set(varItem, DroneInventory.Scan({code: BarcodeReader1.Value, action: "out", quantity: 1, by: User().FullName}).item)`

Item categories: Skydio Drone, Battery, Battery Kit, Charging Dock, Dual Charger, Power Adapter, Propeller, NightSense, Spotlight, Speaker, Parachute, Module / Sensor, Controller, Case, Landing Mat, Thermal Camera, Starlink Router Kit, Starlink Mount, Gimbal, Other.

## Accounts
- Viewing is open. Making changes needs a signed-in user (or the API key, for Power Apps).
- The first person to open the app creates the **admin** account (name, email or username, password).
- Admins add and remove people under the account button (top right). New people sign in with the temporary password and can change it there.
- Passwords are stored as scrypt hashes in a private Blob file (`inventory/users.json`). Changing a password signs out that person's other devices; removing a person blocks them immediately.
- API: `GET /api/auth`, `POST /api/auth` with `action` = `setup` | `login` | `password` | `list` | `add` | `remove`. Signed-in requests send `Authorization: Bearer <token>`.
