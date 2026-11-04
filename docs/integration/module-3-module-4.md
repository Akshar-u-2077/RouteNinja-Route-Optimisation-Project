# Module 3 ↔ Module 4 Integration Agreement

**Project:** RouteNinja — Smart and Explainable Route Optimization System  
**Module 3:** Route Intelligence & Decision Support — Bhaskar  
**Module 4:** User Workspace & Route Management — Akshar  
**Agreement:** B  
**Status:** Finalized and agreed by both module owners

---

## 1. Purpose

This document defines the integration contract between Module 3 and Module 4.

Module 3 generates route intelligence, alternatives and simulations. When a user selects a preferred route, Module 3 sends the selection to Module 4.

Module 4 manages the selected route and optionally saves it in the user's workspace.

The integration maintains clear ownership of route intelligence, simulation history and saved routes.

## 2. Responsibilities and Data Ownership

### Module 3 — Route Intelligence & Decision Support

Module 3 owns:

- Route explanations and analysis.
- Route alternatives.
- Human-versus-algorithm comparison.
- Vehicle and eco analysis.
- What-if simulations.
- Simulation creation and simulation history.
- Selected route identification.
- Complete route retrieval API.

### Module 4 — User Workspace & Route Management

Module 4 owns:

- User authentication and JWT validation.
- Authenticated user identification.
- Selected-route management.
- Saved-route creation and management.
- User-facing route history.
- Route reuse.
- Storage of simulation references where applicable.

### Ownership rules

1. Module 3 independently manages simulation history.
2. Module 4 manages saved routes.
3. Module 4 does not create or maintain a duplicate simulation-history table.
4. Module 4 stores `simulation_id` as a reference when applicable.
5. Module 4 stores the required route details when saving a selected route.

---

## 3. Route Selection API

**Direction:** Module 3 → Module 4

**HTTP Method:** POST

**Endpoint:**

`POST /api/v1/workspace/routes/selection`

This endpoint receives the route selected by the user in Module 3.

### 3.1 Request Body — Normal Alternative

```json
{
  "selected_route_id": "route-uuid",
  "source_module": "intelligence",
  "source_type": "alternative",
  "simulation_id": null,
  "save_requested": true
}
```

### 3.2 Request Body — Simulated Route

```json
{
  "selected_route_id": "route-uuid",
  "source_module": "intelligence",
  "source_type": "simulation",
  "simulation_id": "simulation-uuid",
  "save_requested": true
}
```

### 3.3 Request Fields

| Field | Type | Description |
|---|---|---|
| `selected_route_id` | UUID | Identifies the selected route |
| `source_module` | String | Identifies the originating module; value is `intelligence` |
| `source_type` | String | `alternative` or `simulation` |
| `simulation_id` | UUID or null | Corresponding simulation ID; null for normal alternatives |
| `save_requested` | Boolean | Indicates whether Module 4 should save the route |

### 3.4 User Identification

The request body must not contain `user_id`.

Module 4 will:

1. Receive the authenticated user's JWT.
2. Validate the JWT.
3. Extract the authenticated user ID.
4. Associate the selection and any saved route with that user.

The authenticated user identity must never be trusted from a client-supplied request-body field.

---

## 4. Complete Route Retrieval API

**Direction:** Module 4 → Module 3

**HTTP Method:** GET

**Endpoint:**

`GET /api/v1/intelligence/routes/{selected_route_id}`

Module 4 uses this endpoint to retrieve the complete route before saving it.

### 4.1 Expected Information

Module 3 will return:

- Ordered location IDs.
- Complete stop sequence.
- Available route measurements.
- Other available route details required for route saving and reuse.

The exact response JSON structure and field names are to be defined in the shared API implementation specification.

### 4.2 Authorization

Module 3 is responsible for validating that the authenticated user has access to the requested route.

Module 4 must not assume that possession of a `selected_route_id` alone grants access.

The service-to-service authentication and trusted user-context propagation mechanism must be agreed and implemented securely between the services.

---

## 5. Selection and Saving Behaviour

Module 4's behaviour depends on `save_requested`.

### 5.1 When `save_requested` is true

Module 4 must:

1. Validate the incoming request and authenticated user.
2. Retrieve the complete route using `selected_route_id`.
3. Allow Module 3 to validate route access.
4. Store the required route details in `workspace.saved_routes`.
5. Store the relevant source information.
6. Store `simulation_id` as a reference if the route originated from a simulation.
7. Return a successful creation response.

**Expected HTTP Status:** `201 Created`

Illustrative response:

```json
{
  "success": true,
  "message": "Route selected and saved successfully",
  "data": {
    "selection_id": "selection-uuid",
    "selected_route_id": "route-uuid",
    "saved": true,
    "saved_route_id": "saved-route-uuid"
  },
  "error": null
}
```

### 5.2 When `save_requested` is false

Module 4 must:

1. Acknowledge the route selection.
2. Not retrieve the route solely for creating a saved-route record.
3. Not create a record in `workspace.saved_routes`.
4. Leave simulation-history management to Module 3.

**Expected HTTP Status:** `200 OK`

Illustrative response:

```json
{
  "success": true,
  "message": "Route selection received",
  "data": {
    "selection_id": "selection-uuid",
    "selected_route_id": "route-uuid",
    "saved": false,
    "saved_route_id": null
  },
  "error": null
}
```

---

## 6. Saved Route Data

When a route is saved, Module 4 must preserve the information required to display and reuse it.

The saved-route record should include:

- Its own saved-route UUID.
- Authenticated user association.
- Selected route ID.
- Source module.
- Source type.
- Simulation ID, when applicable.
- Complete ordered route sequence.
- Available route measurements.
- Creation timestamp.

The exact database column definitions will be finalized as part of Module 4's database design.

### Important rule

Module 4 must store the route details needed for future reuse. It must not depend exclusively on the continued availability of Module 3's simulation history.

---

## 7. Simulation History

Simulation history belongs exclusively to Module 3.

For simulated routes:

- Module 3 generates and maintains `simulation_id`.
- Module 3 stores simulation details and history.
- Module 4 stores `simulation_id` only as a reference when saving the selected route.
- Module 4 does not copy simulation history into its own schema.
- Module 4 can retrieve simulation details from Module 3 when required and supported by its API.

For normal alternatives, `simulation_id` is null.

---

## 8. Integration Workflow

The agreed workflow is:

1. Module 2 generates the optimized route.
2. Module 3 receives optimization results.
3. Module 3 generates explanations and alternatives.
4. The user selects a preferred route in Module 3.
5. Module 3 sends the selection to Module 4 through the route-selection endpoint.
6. Module 4 identifies the authenticated user using the JWT.
7. If saving is requested, Module 4 retrieves the complete route from Module 3.
8. Module 3 validates route access and returns the route details.
9. Module 4 stores the route in `workspace.saved_routes`.
10. If saving is not requested, Module 4 acknowledges the selection without creating a saved-route record.
11. Module 3 continues maintaining simulation history independently.

---

## 9. API Contract Summary

| Item | Agreed Contract |
|---|---|
| Selection direction | Module 3 → Module 4 |
| Selection method | POST |
| Selection endpoint | `/api/v1/workspace/routes/selection` |
| Route retrieval direction | Module 4 → Module 3 |
| Retrieval method | GET |
| Retrieval endpoint | `/api/v1/intelligence/routes/{selected_route_id}` |
| User identification | JWT validated by Module 4 |
| User ID in selection body | Not included |
| Source module | `intelligence` |
| Source types | `alternative`, `simulation` |
| Simulation ID | UUID for simulation; null for alternative |
| Save requested | Boolean |
| Successful saving | HTTP 201 |
| Selection without saving | HTTP 200 |
| Simulation history owner | Module 3 |
| Saved routes owner | Module 4 |

---

## 10. Integration Rules

1. Module 3 owns route intelligence and simulation history.
2. Module 4 owns saved routes and user-facing route management.
3. Module 4 obtains user identity from the validated JWT.
4. Module 4 must not accept `user_id` from the selection request body.
5. Module 4 retrieves complete route details from Module 3 when saving is requested.
6. Module 3 validates access to the requested route.
7. Module 4 stores `simulation_id` as a reference, not as copied simulation history.
8. Both modules must preserve the agreed endpoint paths and request field names.
9. Neither module should independently change the shared contract without coordinating with the other module owner.

---

## 11. Details Reserved for Implementation Specification

The following details were not fully specified in the finalized agreement and must not be assumed:

- Exact response JSON structure of the complete route retrieval endpoint.
- Internal service authentication and trusted user-context transport mechanism.
- Exact error response fields and HTTP status codes for failed retrieval or inaccessible routes.
- Exact database column definitions for `workspace.saved_routes`.
- Whether a separate selection record is persisted when `save_requested` is false.

These details should be agreed upon during API and database implementation planning.

---

## 12. Final Agreement

Both module owners have agreed to this integration approach.

**Module 3 owns:**
- Route intelligence.
- Route analysis.
- Alternatives.
- Simulation creation and history.
- Complete route retrieval.

**Module 4 owns:**
- Authenticated user identification.
- Selected-route management.
- Saved routes.
- User-facing route history.

This document is the shared reference for implementing the Module 3 ↔ Module 4 integration in RouteNinja.

**Agreement Status: FINALIZED**