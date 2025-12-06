# MERN Authentication System

A complete authentication system built with MongoDB, Express.js, and Node.js featuring email verification, password reset, and user profile management.

## Features

- User Registration with Email Verification
- OTP-based Account Verification
- Login/Logout with JWT Authentication
- Password Reset via Email
- User Profile Management
- User Preferences Management
- Secure Password Hashing
- HTTP-Only Cookies
- Automatic Cleanup of Unverified Accounts

## Tech Stack

- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **JWT** - Authentication
- **Bcrypt** - Password hashing
- **Nodemailer** - Email service
- **Node-Cron** - Task scheduling

## Installation

1. Clone the repository
```bash
git clone <your-repo-url>
cd MERN_AUTHENTICATION/server
```

2. Install dependencies
```bash
npm install
```

3. Create `.env` file in the root directory
```env
PORT=4000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
MONGO_URI=mongodb://localhost:27017/your_database_name
JWT_SECRET_KEY=your_jwt_secret_key
JWT_EXPIRE=7d
COOKIE_EXPIRE=7
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_app_password
SMTP_FROM_NAME=Your App Name
SMTP_FROM_EMAIL=noreply@yourapp.com
```

4. Start the server
```bash
npm run dev
```

## API Endpoints

### Public Routes

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/user/register` | Register new user |
| POST | `/api/v1/user/otp-verification` | Verify OTP |
| POST | `/api/v1/user/resend-otp` | Resend OTP |
| POST | `/api/v1/user/login` | User login |
| POST | `/api/v1/user/password/forgot` | Request password reset |
| PUT | `/api/v1/user/password/reset/:token` | Reset password |

### Protected Routes

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/user/me` | Get user profile |
| GET | `/api/v1/user/logout` | Logout user |
| PUT | `/api/v1/user/update-profile` | Update profile |
| PUT | `/api/v1/user/update-preferences` | Update preferences |
| PUT | `/api/v1/user/change-password` | Change password |
| DELETE | `/api/v1/user/delete-account` | Delete account |

## Project Structure

```
server/
├── automation/
│   └── removeUnverifiedAccounts.js
├── controllers/
│   └── userController.js
├── database/
│   └── dbConnection.js
├── middlewares/
│   ├── auth.js
│   ├── catchAsyncError.js
│   └── error.js
├── models/
│   └── userModel.js
├── routes/
│   └── userRouter.js
├── utils/
│   ├── generateEmailTemplate.js
│   ├── sendEmail.js
│   └── sendToken.js
├── .env
├── app.js
├── package.json
└── server.js
```

## Scripts

```bash
npm start          # Start production server
npm run dev        # Start development server with nodemon
```

## License

MIT

## Author

Akshat Gupta
