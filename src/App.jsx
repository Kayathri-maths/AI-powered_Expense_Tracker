import { useState } from "react";
import { GoogleGenerativeAI } from "@google/generative-ai";

function App() {
  const [aiInput, setAiInput] = useState("");
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);

  const genAI = new GoogleGenerativeAI(import.meta.env.VITE_GEMINI_API_KEY);

  // 🎤 Voice Input
  const startListening = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Speech Recognition not supported");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.start();
    setListening(true);

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setAiInput(transcript);
      handleAddAI(transcript);
      setListening(false);
    };

    recognition.onerror = () => setListening(false);
  };

  // 🤖 Gemini AI
  const handleAddAI = async (inputText) => {
    const text = inputText || aiInput;
    if (!text) return;

    setLoading(true);

    try {
      const model = genAI.getGenerativeModel({
        model: "gemini-1.5-flash-latest",
      });
      const today = new Date().toISOString().split("T")[0];

      const prompt = `
      You are an expense extraction assistant.
      Extract details in JSON format from the text: "${text}"

      Include:
      - title
      - amount (number)
      - category
      - description
      - date (use ${today})

      Return only JSON.
      `;

      const result = await model.generateContent(prompt);
      const response = await result.response.text();

      const cleaned = response.replace(/```json|```/g, "").trim();
      const data = JSON.parse(cleaned);

      setExpenses((prev) => [data, ...prev]);
      setAiInput("");
    } catch (error) {
      alert("AI extraction failed");
      console.error(error);
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-100 flex justify-center p-6">
      <div className="w-full max-w-md space-y-6">
        <h1 className="text-2xl font-bold text-center">
          AI Expense Tracker (with Gemini + Voice)
        </h1>

        {/* Add Expense Card */}
        <div className="bg-white p-5 rounded-xl shadow">
          <h3 className="font-semibold mb-3">Add Expense with AI or Voice</h3>

          <input
            type="text"
            placeholder='e.g. "100 rupees biryani" or say it aloud'
            value={aiInput}
            onChange={(e) => setAiInput(e.target.value)}
            className="w-full border rounded-lg p-2 mb-4"
          />

          <div className="flex gap-3">
            <button
              onClick={() => handleAddAI()}
              className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 rounded-lg"
            >
              {loading ? "Processing..." : "Add with AI"}
            </button>

            <button
              onClick={startListening}
              className="flex-1 bg-purple-500 hover:bg-purple-600 text-white py-2 rounded-lg"
            >
              {listening ? "Listening..." : "🎤 Speak"}
            </button>
          </div>
        </div>

        {/* Expense List */}
        <div className="bg-white p-5 rounded-xl shadow">
          <h3 className="font-semibold mb-3">Expense List</h3>

          {expenses.length === 0 && (
            <p className="text-gray-500">No expenses yet</p>
          )}

          <div className="space-y-3">
            {expenses.map((exp, index) => (
              <div key={index} className="border-b pb-2 last:border-none">
                <h4 className="font-medium">
                  {exp.title} - ₹{exp.amount} ({exp.date})
                </h4>
                <p className="text-sm text-gray-600">{exp.description}</p>
                <span className="inline-block mt-1 text-xs bg-indigo-100 text-indigo-600 px-2 py-1 rounded">
                  {exp.category}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
