// Utility function to generate HTML email template for verification code
export const generateEmailTemplate = (verificationCode) => {
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Email Verification</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          line-height: 1.6;
          color: #333;
          max-width: 600px;
          margin: 0 auto;
          padding: 20px;
        }
        .container {
          background-color: #f4f4f4;
          border-radius: 10px;
          padding: 30px;
          text-align: center;
        }
        .header {
          background-color: #4CAF50;
          color: white;
          padding: 20px;
          border-radius: 10px 10px 0 0;
          margin: -30px -30px 20px -30px;
        }
        .code-box {
          background-color: white;
          border: 2px dashed #4CAF50;
          border-radius: 8px;
          padding: 20px;
          margin: 20px 0;
          font-size: 32px;
          font-weight: bold;
          letter-spacing: 5px;
          color: #4CAF50;
        }
        .footer {
          margin-top: 30px;
          font-size: 12px;
          color: #777;
        }
        .warning {
          background-color: #fff3cd;
          border: 1px solid #ffc107;
          border-radius: 5px;
          padding: 10px;
          margin: 20px 0;
          color: #856404;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Email Verification</h1>
        </div>
        
        <p>Thank you for registering! Please use the verification code below to complete your registration:</p>
        
        <div class="code-box">
          ${verificationCode}
        </div>
        
        <div class="warning">
          <strong>⚠️ Important:</strong> This code will expire in 10 minutes.
        </div>
        
        <p>If you didn't request this verification code, please ignore this email.</p>
        
        <div class="footer">
          <p>This is an automated email. Please do not reply to this message.</p>
          <p>&copy; ${new Date().getFullYear()} Your App Name. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;
};