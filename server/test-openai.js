require('dotenv').config();

async function testOpenAI() {
  const apiKey = process.env.OPENAI_API_KEY;
  
  if (!apiKey) {
    console.error("❌ No API key found in .env file. Please check your OPENAI_API_KEY.");
    return;
  }

  console.log("Testing OpenAI API Key...\n");

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: "Ping! Please reply with a short greeting." }],
        max_tokens: 20
      })
    });

    if (response.ok) {
      const data = await response.json();
      console.log("✅ Success! Your API key works and generated a response.");
      console.log(`🤖 AI says: "${data.choices[0].message.content}"`);
    } else {
      const errorData = await response.json();
      console.error("❌ Failed! Your API key could not generate a response.\n");
      console.error("Error Message:", errorData.error?.message || response.statusText);
    }
  } catch (error) {
    console.error("❌ Network error:", error.message);
  }
}

testOpenAI();
