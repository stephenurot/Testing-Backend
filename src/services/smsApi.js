import axios from "axios";

// Netlify functions URL - will be /.netlify/functions/ in production
const API_BASE_URL =
  process.env.NODE_ENV === "production"
    ? "" // Empty for Netlify functions (relative path)
    : "http://localhost:8888"; // For local development with Netlify Dev

export const sendSMS = async (phoneNumber, message) => {
  try {
    // Validate inputs
    if (!phoneNumber || !message) {
      throw new Error("Phone number and message are required");
    }

    console.log("🔍 DEBUG - Original phone number:", phoneNumber);

    // Clean and format phone number
    let cleanNumber = phoneNumber.replace(/\D/g, "");

    // Ensure proper Philippine number format
    if (!cleanNumber.startsWith("63")) {
      cleanNumber = "63" + cleanNumber;
    }

    // Validate Philippine number format - UPDATED to 12 digits
    if (cleanNumber.length !== 12 || !cleanNumber.startsWith("63")) {
      throw new Error(
        `Invalid Philippine phone number format. Expected: 63XXXXXXXXXX (12 digits total). Got: ${cleanNumber} (${cleanNumber.length} digits)`
      );
    }

    console.log("✅ VALIDATION PASSED - Sending SMS to:", cleanNumber);

    // Updated for Netlify functions
    const response = await axios.post(
      `${API_BASE_URL}/.netlify/functions/send-sms`,
      {
        phoneNumber: cleanNumber,
        message: message.substring(0, 160),
      },
      {
        headers: {
          "Content-Type": "application/json",
        },
        timeout: 20000,
      }
    );

    console.log("✅ SMS API Success:", response.data);
    return response.data;
  } catch (error) {
    console.error("❌ SMS API Error Details:", {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message,
    });

    const errorMessage =
      error.response?.data?.error ||
      error.response?.data?.details ||
      error.message ||
      "Unknown error occurred";

    throw new Error(`SMS sending failed: ${errorMessage}`);
  }
};

export const sendEmail = async (
  to,
  subject,
  message,
  customerName,
  equipment
) => {
  try {
    console.log("📧 Preparing to send email...");

    // Updated for Netlify functions
    const response = await axios.post(
      `${API_BASE_URL}/.netlify/functions/send-email`,
      {
        to: to,
        subject: subject,
        message: message,
        customerName: customerName,
        equipment: equipment,
      },
      {
        headers: {
          "Content-Type": "application/json",
        },
        timeout: 30000,
      }
    );

    console.log("✅ Email sent successfully:", response.data);
    return response.data;
  } catch (error) {
    console.error("❌ Email sending failed:", error);
    const errorMessage =
      error.response?.data?.error ||
      error.response?.data?.details ||
      error.message ||
      "Unknown error occurred";

    throw new Error(`Email sending failed: ${errorMessage}`);
  }
};

export const checkBackendHealth = async () => {
  try {
    console.log("🏥 Checking backend health...");
    // Updated for Netlify functions
    const response = await axios.get(
      `${API_BASE_URL}/.netlify/functions/health`,
      {
        timeout: 5000,
      }
    );
    console.log("✅ Backend health check passed:", response.data);
    return response.data;
  } catch (error) {
    console.error("❌ Backend health check failed:", error.message);
    throw new Error("Backend server is not responding");
  }
};

// Add this function for local development proxy
export const testSMSAPI = async () => {
  console.log("🧪 Testing SMS API...");
  try {
    const testNumber = "639999275210";
    console.log("🧪 Using test number:", testNumber);

    const result = await sendSMS(
      testNumber,
      "Test message from BioMed Notify System - Connection Successful!"
    );
    console.log("✅ Test successful:", result);
    return result;
  } catch (error) {
    console.error("❌ Test failed:", error);
    throw error;
  }
};
