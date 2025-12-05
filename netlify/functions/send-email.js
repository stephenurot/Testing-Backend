const nodemailer = require("nodemailer");

exports.handler = async (event, context) => {
  // Handle CORS
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
  };

  // Handle preflight OPTIONS request
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 200,
      headers,
      body: "",
    };
  }

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: "Method not allowed" }),
    };
  }

  try {
    const { to, subject, message, customerName, equipment } = JSON.parse(
      event.body
    );

    console.log("📧 Sending Email to:", to);

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
      },
    });

    const mailOptions = {
      from: `"Wayzonmed Biomed Department" <${process.env.GMAIL_USER}>`,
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
      text: message,
    };

    const result = await transporter.sendMail(mailOptions);

    console.log("✅ Email sent successfully:", result.messageId);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        messageId: result.messageId,
        message: "Email sent successfully",
      }),
    };
  } catch (error) {
    console.error("❌ Email Error:", error);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: "Failed to send email",
        details: error.message,
      }),
    };
  }
};
