# 🍽️ HOTEL MAITRI
### Smart Restaurant Management & Digital Ordering System

**Transforming Traditional Restaurant Operations into a Smart Digital Experience!**

![Java](https://img.shields.io/badge/Java-21-orange?style=for-the-badge&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.4.2-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)
![React](https://img.shields.io/badge/React-Frontend-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-Deployment-black?style=for-the-badge&logo=vercel)

**🍴 Digital Ordering | 👨‍🍳 Smart Kitchen | 📊 Restaurant Management**

---

## 🌟 About HOTEL MAITRI

**HOTEL MAITRI** is a modern restaurant management and digital food ordering platform designed to simplify restaurant operations and enhance the customer dining experience.

The system provides a centralized platform connecting **Managers, Chefs, and Customers** through dedicated interfaces.

Customers can scan table QR codes, explore the digital menu, select food items, and place orders without creating an account.

Orders are automatically managed through the Kitchen Display System (KDS), allowing chefs to view and process orders efficiently while managers monitor tables, orders, and billing activities.

The platform also supports Marathi audio announcements for kitchen operations and bilingual menu accessibility.

## ✨ Key Features

| Feature | Description |
|---|---|
| 📱 QR Code Ordering | Customers access menus by scanning table QR codes |
| 🍽️ Digital Menu | Interactive restaurant menu |
| 🌐 Bilingual Menu | English and Marathi language support |
| 🥗 Food Categories | VEG, NON-VEG and DRINKS |
| 👨‍🍳 Kitchen Display System | Real-time kitchen order management |
| 🔊 Marathi Audio Announcements | Voice announcements for kitchen orders |
| 📊 Manager Dashboard | Centralized restaurant management |
| 🧾 Table-wise Billing | Manage orders and bills for individual tables |
| 💳 UPI Payment | QR-based payment claim and manager confirmation |
| 🪑 Table Management | Automatic table booking and controlled availability |
| ⚡ WebSocket Integration | Real-time communication |

## 👥 User Modules

### 1. 👨‍💼 Manager Module

- Manage restaurant tables.
- View table-wise customer orders.
- Monitor order status.
- Generate and manage customer bills.
- Confirm UPI payment claims.
- Close bills and release tables.
- Monitor restaurant operations.

### 2. 👨‍🍳 Chef Module

- View incoming orders on the Kitchen Display System.
- Receive real-time order updates.
- View ordered food items and quantities.
- Update order status.
- Mark orders as completed.
- Receive Marathi audio announcements for kitchen orders.

### 3. 📱 Customer Module

- Scan table QR code to access the digital menu.
- No customer account required.
- Browse food categories.
- Switch between English and Marathi menus.
- Select food items and quantities.
- Place food orders.
- Access UPI QR payment option.

## 🍽️ Digital Menu System

The digital menu provides an organized food browsing experience.

**Main Categories:**

| Category | Description |
|---|---|
| 🥗 VEG | Vegetarian food items |
| 🍗 NON-VEG | Non-vegetarian food items |
| 🥤 DRINKS | Beverages and drinks |

**Additional Features:**
- Category-based menu navigation.
- Subcategory organization.
- English and Marathi language switching.
- Easy food selection and ordering.

## 👨‍🍳 Kitchen Display System (KDS)

The Kitchen Display System helps chefs manage incoming food orders digitally.

**Key Capabilities:**

- Real-time incoming order display.
- Order details and item quantities.
- Kitchen order status management.
- Direct order completion by chefs.
- Marathi text-to-speech announcements.

## 🪑 Smart Table Management

HOTEL MAITRI implements a controlled table management workflow.

**Table Workflow:**

```text
      CUSTOMER SCANS QR
              |
              ▼
        BROWSE MENU
              |
              ▼
        PLACE ORDER
              |
              ▼
       TABLE BOOKED
              |
              ▼
       CHEF RECEIVES ORDER
              |
              ▼
       FOOD PREPARATION
              |
              ▼
       ORDER COMPLETED
              |
              ▼
       CUSTOMER BILL
              |
              ▼
      MANAGER CLOSES BILL
              |
              ▼
       TABLE AVAILABLE
```

**Important Rule:** A table becomes available again only after the manager closes its bill.

## 💳 UPI Payment Workflow

- Customer accesses the UPI QR payment option.
- Customer makes the payment through a UPI application.
- Customer submits a payment claim.
- Manager verifies and confirms the payment.
- Payment status is updated after manager confirmation.

*Payment claims are subject to manager verification.*

## 🏗️ System Architecture

```text
             HOTEL MAITRI SYSTEM
                      |
        ┌─────────────┼─────────────┐
        |             |             |
     MANAGER         CHEF        CUSTOMER
        |             |             |
        └─────────────┼─────────────┘
                      |
                REACT FRONTEND
                      |
             ┌────────┴────────┐
             |                 |
          REST APIs         WEBSOCKET
             |                 |
             └────────┬────────┘
                      |
              SPRING BOOT 3.4.2
                      |
             ┌────────┴────────┐
             |                 |
          BUSINESS          REAL-TIME
           LOGIC           COMMUNICATION
             |                 |
             └────────┬────────┘
                      |
                  POSTGRESQL
                      |
                FLYWAY MIGRATIONS
```

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| ☕ Java 21 | Backend Programming |
| 🍃 Spring Boot 3.4.2 | Backend Framework |
| ⚛️ React.js | Frontend Development |
| ⚡ Vite | Frontend Build Tool |
| 🗄️ PostgreSQL | Database Management |
| 🔄 Flyway | Database Migrations |
| 🔌 WebSocket | Real-Time Communication |
| 🔊 Marathi Text-to-Speech | Kitchen Audio Announcements |
| 📦 Maven | Backend Dependency Management |
| 🔗 Git & GitHub | Version Control |

## ⚙️ Installation & Setup

### Step 1: Clone Repository

```bash
git clone https://github.com/HarshuPatil1216/HOTEL-MAITRI.git
```

### Step 2: Navigate to Project

```bash
cd HOTEL-MAITRI
```

### Step 3: Backend Setup

Navigate to the Spring Boot backend directory.

Configure the following:

- Java 21
- PostgreSQL database connection
- Database username and password
- Required application environment variables

Build the backend:

```bash
mvn clean install
```

Run the backend:

```bash
mvn spring-boot:run
```

### Step 4: Frontend Setup

Navigate to the React frontend directory.

Install dependencies:

```bash
npm install
```

Start the frontend:

```bash
npm run dev
```

## 🌐 Live Deployment

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | PostgreSQL (Cloud) |

**Live Application:**

[🍽️ HOTEL MAITRI – Visit Website](https://hotel-maitri.vercel.app/)

**GitHub Repository:**

[View HOTEL MAITRI on GitHub](https://github.com/HarshuPatil1216/HOTEL-MAITRI)

## 🔐 System Highlights

- Separate interfaces for Manager, Chef and Customer.
- QR-based ordering without customer registration.
- Real-time kitchen order communication.
- Controlled table availability.
- Manager-verified UPI payment claims.
- Bilingual menu experience.
- Marathi audio announcements.

## 🚀 Future Enhancements

- 📍 Advanced restaurant analytics.
- 📱 Dedicated customer mobile application.
- 📊 Sales and revenue reporting.
- 🔔 Advanced order notifications.
- 📈 Food demand and inventory analytics.
- ⭐ Customer feedback and rating system.

## 👨‍💻 Developer

### Harshavardhan Sadanand Patil

**Third Year | Computer Science & Engineering (AI & ML)**

KIT's College of Engineering, Kolhapur

[![GitHub](https://img.shields.io/badge/GitHub-HarshuPatil1216-black?style=for-the-badge&logo=github)](https://github.com/HarshuPatil1216)

[![HOTEL MAITRI](https://img.shields.io/badge/Project-HOTEL_MAITRI-orange?style=for-the-badge&logo=github)](https://github.com/HarshuPatil1216/HOTEL-MAITRI)

---

### 🍽️ HOTEL MAITRI

**Smart Ordering. Smarter Kitchens. Better Dining.**

⭐ If you like this project, don't forget to star the repository!

**Built with ❤️ using Java, Spring Boot, React & PostgreSQL.**
