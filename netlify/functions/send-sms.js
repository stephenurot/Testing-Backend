const axios = require("axios");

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
    const { phoneNumber, message } = JSON.parse(event.body);

    console.log("📱 Sending SMS to:", phoneNumber);

    const payload = new URLSearchParams({
      api_key: process.env.MOVIDER_API_KEY,
      api_secret: process.env.MOVIDER_API_SECRET,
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

    console.log("✅ SMS sent successfully:", response.data);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(response.data),
    };
  } catch (error) {
    console.error("❌ SMS Error:", error.response?.data || error.message);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: "Failed to send SMS",
        details: error.response?.data || error.message,
      }),
    };
  }
};
