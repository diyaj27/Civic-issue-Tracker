# Civic Issue Tracker

A web application where citizens report civic problems (potholes, garbage, water leaks, street lights) with a photo and a map location, and administrators review, update and respond to them.

**Stack:** Java 17+, Spring Boot, Spring Security (JWT), Spring Data JPA / Hibernate, MySQL, React, Vite, Tailwind CSS, Leaflet.

## Features
- Home page with live statistics and a feature overview
- Registration and login (BCrypt-hashed passwords, JWT, role-based access: citizen / admin)
- Citizens: raise complaints with category, priority, photo and map location; see only their own complaints and the admin's responses
- Duplicate detection: an open complaint of the same category within 50 m is merged instead of duplicated
- Admin: all complaints on a map and in a list, search and filter, change status (Pending, Accepted, In progress, Completed, Rejected) and reply to the citizen
- Validation, success/warning/error notifications, session expiry handling

## Run locally
Requirements: JDK 17+, Maven, Node 18+, MySQL 8 (root password `root`, or edit `backend/src/main/resources/application.yml`).

```
cd backend
mvn spring-boot:run          # http://localhost:8080 (creates the database and tables)

cd frontend
npm install
npm run dev                  # http://localhost:5173
```
Default admin account: `admin@civic.com` / `admin123` (change it before deploying). Citizens register from the UI.

## Structure
- `backend/src/main/java/com/civic`: controller, entities, repositories, JWT and security configuration
- `frontend/src/App.jsx`: pages and components
