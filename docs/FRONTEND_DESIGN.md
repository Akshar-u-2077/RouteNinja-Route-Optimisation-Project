# RouteNinja — FRONTEND DESIGN

## Visual Direction
- **Product Identity**: Logistics SaaS application with clean, professional appearance
- **Color Palette**: Derived from RouteNinja brand identity (to be defined from PPTX)
- **Typography**: System fonts with clear hierarchy and readable sizes
- **Component Style**: Reusable, accessible components with consistent design tokens

## Page Inventory

### 1. Login & Registration
- Login form with email/password or JWT-based auth
- Registration form with user onboarding
- Validation feedback for all fields
- Links to toggle between login/register

### 2. Authenticated Application Shell
- **Sidebar/Top Navigation**: Consistent across all authenticated pages
- **User Context**: Display user name/avatar; logout access
- **Responsive**: Collapsible sidebar on mobile, full sidebar on desktop

### 3. Dashboard
- **Useful Summary Data**: Recent routes, vehicle count, quick stats
- **Empty States**: Clear messaging when no data exists
- **Responsive Layout**: Adapts to mobile/desktop viewports

### 4. Route Planner
- **Depot Selection**: Dropdown or map marker selection for depot
- **Delivery Location Entry**: Address input with validation
- **Validation Feedback**: Real-time error/success messages for:
  - Address validation
  - Location count (2-50 including depot)
  - Duplicate locations
- **Algorithm Selection**: Radio buttons or dropdown for:
  - Nearest Neighbor
  - Nearest Neighbor + 2-Opt
- **Route Generation Button**: Triggered after geocoding succeeds

### 5. Map & Route Results
- **Leaflet Map** with OpenStreetMap tiles
- **Markers**: Depot distinguished from delivery locations
- **Route Polyline**: Actual road-based geometry (not straight lines)
- **Fit-to-Bounds**: Map auto-zooms to show entire route
- **Legend**: Shows depot, deliveries, route path
- **Loading State**: Skeleton/spinner during matrix generation
- **Error State**: Useful message if route cannot be displayed

### 6. Metrics Panel
- **Distance**: In kilometres (`km`)
- **Duration**: In minutes
- **Computation Time**: In milliseconds
- **Actual Improvement**: Where NN+2-Opt improves on raw NN
- **Shows**: Where available (after optimization run)

### 7. Route Alternatives & Explanation Panel
- **Alternatives List**: From supported optimization algorithms
- **Each Alternative**: Labeled with algorithm and metrics
- **Rule-Based Explanations**: Grounded in actual route metrics and sequence
- **Toggle**: Show/hide explanations

### 8. Human-Versus-Algorithm Comparison
- **User Route Input**: Text field or map interaction to enter a route
- **Comparison Results**: User route distance/duration vs. system-optimized route
- **Uses Road Matrices**: Not straight-line distances when available
- **Visual Indicator**: Which route is better for the given objective

### 9. What-If Simulation Interface
- **Add Location**: Add a new delivery location; triggers fresh geocoding + matrix + optimization
- **Remove Location**: Remove a location; triggers recalculation
- **Change Depot**: Select new depot; triggers full recalculation
- **Preserve Original**: Original route remains unchanged; new result labeled as simulation
- **Comparison**: Before/after metrics displayed

### 10. Vehicle Management & Fuel/Cost Analysis
- **Vehicle Entry**: Enter vehicle efficiency (e.g., km/litre) and fuel price (INR/litre)
- **Cost Estimate**: INR operating cost based on route distance and entered values
- **Missing/Efficiency Handling**: Safe defaults; no fabricated fuel prices
- **Explicit Units and Assumptions**: Clearly documented

### 11. Saved Routes & Route History
- **Saved Routes**: User can save and name routes for later access
- **Route History**: List of previously viewed/saved routes
- **Persistence**: Routes persist across sessions (database-backed)

### 12. Profile & Preferences
- **Profile Management**: Update user information
- **Preferences**: saved route display, default algorithms, etc.

## UI Behaviour Requirements

### Every Visible Control Must Work or Be Explicitly Disabled With Reason
- No dead buttons, placeholder links, fake charts, or fabricated KPIs
- No non-functional navigation

### State Management
- **Loading States**: Show spinner/skeleton during API calls (geocoding, matrix, optimization)
- **Success States**: Display results after successful operations
- **Empty States**: Clear messaging when no routes/places exist yet
- **Error States**: Useful messages (not stack traces or generic "unknown error")

### Address & Location Validation
- Validate addresses and location count; explain the 2-50 limit including depot
- Prevent optimization until geocoding and matrix generation succeed
- Show which location is the depot and ensure route starts/ends there

### Map & Route List Synchronization
- Keep map markers and route list synchronized
- Clicking a route in the list highlights the map marker; clicking a marker shows route details

### Accessibility
- Accessible labels on all controls
- Keyboard-friendly controls (Tab order, Enter/Space activation)
- Responsive layout (desktop and mobile)
- Readable contrast ratios

### Visual Guidelines
- Avoid excessive animation and visual clutter
- Consistent spacing and component styling
- Transparent background where appropriate

## Screenshot Requirements (to capture after app is running)
- Login page
- Dashboard (with empty state and with data)
- Route planner before calculation
- Successful route/map result
- Alternatives/explanation panel
- Vehicle analysis panel
- Saved routes/history

---
*Derive visual direction from RouteNinja identity; do not copy low-resolution architecture diagrams as UI.*