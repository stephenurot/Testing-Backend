const express = require("express");
const cors = require("cors");
const axios = require("axios");
const nodemailer = require("nodemailer");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Gmail Transporter Configuration
const createTransporter = () => {
  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: "stephenurot69@gmail.com", // ← Replace with your Gmail
      pass: "zhnc qdtw jtuj eedk", // ← Replace with Gmail App Password
    },
  });
};

// SMS API proxy endpoint
app.post("/api/send-sms", async (req, res) => {
  try {
    const { phoneNumber, message } = req.body;

    console.log("Sending SMS to:", phoneNumber);
    console.log("Message:", message);

    const payload = new URLSearchParams({
      api_key: "35B1zmOtz8zFq1XLW1EoB26wUKD",
      api_secret: "nkXWjUY3SunDHBKTuYjYopPnfjtsLwGwA2nNySoA",
      to: phoneNumber,
      text: message,
      from: "BioMed Gaw",
    });

    const response = await axios.post(
      "https://api.movider.co/v1/sms",
      payload,
      {
        headers: {
          accept: "application/json",
          "content-type": "application/x-www-form-urlencoded",
        },
        timeout: 15000,
      }
    );

    console.log("Movider API Response:", response.data);
    res.json(response.data);
  } catch (error) {
    console.error("Backend SMS Error:", {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message,
    });

    res.status(500).json({
      error: "Failed to send SMS",
      details: error.response?.data || error.message,
      status: error.response?.status,
    });
  }
});

// Gmail Email API endpoint
app.post("/api/send-email", async (req, res) => {
  try {
    const { to, subject, message, customerName, equipment } = req.body;

    console.log("📧 Sending Email to:", to);
    console.log("📧 Subject:", subject);
    console.log("📧 Customer:", customerName);
    console.log("📧 Equipment:", equipment);

    const transporter = createTransporter();

    const mailOptions = {
      from: "Wayzonmed Biomed Department <stephenurot69@gmail.com>", // ← Use your Gmail
      to: to,
      subject: subject,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <style>
                body { font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f5f5f5; }
                .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; color: white; }
                .content { padding: 30px; background: white; }
                .message { background: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0; line-height: 1.6; }
                .footer { background: #f1f1f1; padding: 20px; text-align: center; color: #666; font-size: 12px; }
                .details { background: #e8f4fd; padding: 15px; border-radius: 8px; margin: 20px 0; }
            </style>
        </head>
        <body>
            <div class="header">
                <h1 style="margin: 0; font-size: 28px;">BioMed Notify</h1>
                <p style="margin: 5px 0 0 0; opacity: 0.9;">Medical Equipment Maintenance System</p>
            </div>
            
            <div class="content">
                <h2 style="color: #333; margin-bottom: 10px;">${subject}</h2>
                
                <div class="message">
                    ${message.replace(/\n/g, "<br>")}
                </div>
                
                <div class="details">
                    <p style="margin: 0; color: #666;">
                        <strong>Customer:</strong> ${customerName}<br>
                        <strong>Equipment:</strong> ${equipment}<br>
                        <strong>Message Type:</strong> Maintenance Notification<br>
                        <strong>Sent:</strong> ${new Date().toLocaleString()}
                    </p>
                </div>
            </div>
            
            <div class="footer">
                <p>This is an automated message from BioMed Notify System</p>
                <p>Please do not reply to this email</p>
            </div>
        </body>
        </html>
      `,
      text: message, // Plain text version
    };

    const result = await transporter.sendMail(mailOptions);

    console.log("✅ Email sent successfully:", result.messageId);
    console.log("✅ Response:", result.response);

    res.json({
      success: true,
      messageId: result.messageId,
      response: result.response,
      message: "Email sent successfully via Gmail",
    });
  } catch (error) {
    console.error("❌ Email sending error:", error);
    res.status(500).json({
      error: "Failed to send email",
      details: error.message,
      fullError: error,
    });
  }
});

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    message: "Backend server is running",
    services: ["SMS", "Email"],
    timestamp: new Date().toISOString(),
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Backend server running on http://localhost:${PORT}`);
  console.log(`📞 SMS API endpoint: http://localhost:${PORT}/api/send-sms`);
  console.log(`📧 Email API endpoint: http://localhost:${PORT}/api/send-email`);
  console.log(`🏥 Health check: http://localhost:${PORT}/api/health`);
});
