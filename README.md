# Large File Sharing System Dashboard

A web application built with Express.js and Node.js to connect to a PostgreSQL database named `filedb` and display all user tables with their data.

## Features

- Connect to PostgreSQL database `filedb`
- Display all user tables in the database
- View table structure (columns, data types, nullable info)
- View table data (first 100 records)
- Modern, responsive web interface
- Error handling and loading states

## Screenshots

### Dashboard Overview
![Dashboard](screenshots/desktop.png)

### Analytics View
![Analytics](screenshots/Analytics.png)

### User Management
![Users](screenshots/User.png)

### File Management
![Files and Folders](screenshots/Files and folder.png)

### Database Connections
![Connections](screenshots/Connections.png)

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure database connection:**
   - Open the `.env` file
   - Update the database connection details:
     ```
     DB_HOST=localhost
     DB_PORT=5432
     DB_NAME=filedb
     DB_USER=postgres
     DB_PASSWORD=your_password_here
     ```

3. **Start the server:**
   ```bash
   node server.js
   ```

4. **Open your browser:**
   Navigate to `http://localhost:3000`

## API Endpoints

- `GET /api/tables` - Returns all user tables in the database
- `GET /api/table/:tableName` - Returns table structure and data for a specific table

## Project Structure

```
Admin/
├── server.js          # Express server and API routes
├── db.js              # PostgreSQL database connection
├── .env               # Environment variables (database config)
├── package.json       # Node.js project configuration
├── package-lock.json  # Dependency lock file
├── start.sh           # Startup script
├── controllers/       # Application controllers
│   ├── authController.js
│   ├── dashboardController.js
│   └── userController.js
├── models/            # Data models
│   ├── dashboardModel.js
│   └── userModel.js
├── routes/            # API routes
│   ├── authRoutes.js
│   ├── dashboardRoutes.js
│   └── userRoutes.js
├── middleware/        # Custom middleware
│   └── auth.js
├── views/             # View templates
│   ├── dashboardView.js
│   └── userView.js
├── public/            # Static assets
│   ├── index.html     # Main dashboard page
│   ├── login.html     # Login page
│   ├── register.html  # Registration page
│   ├── css/           # Stylesheets
│   ├── js/            # JavaScript files
│   └── img/           # Images
├── screenshots/       # Project screenshots
└── README.md         # This file
```

## Dependencies

- **express** - Web framework for Node.js
- **pg** - PostgreSQL client for Node.js
- **dotenv** - Environment variable management

## Usage

1. Make sure your PostgreSQL server is running
2. Ensure the database `filedb` exists
3. Configure your database credentials in `.env`
4. Start the server and visit the web interface
5. Click on any table to view its structure and data

## Security Notes

- Never commit `.env` file to version control
- Use strong database passwords
- Consider adding authentication for production use
- The application currently shows all tables - consider restricting access in production
