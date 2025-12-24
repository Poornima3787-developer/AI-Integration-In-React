import { useState } from "react";
import { GoogleGenAI } from "@google/genai";


function App() {
  const [aiInput,setAiInput]=useState('');
  const [expenses,setExpenses]=useState([]);
  const [loading,setLoading]=useState(false);
  const [listening,setListening]=useState(false);

  const ai=new GoogleGenAI({apiKey:process.env.AI_API_KEY});

  const handleAddAI=async(inputText)=>{
    const text=inputText||aiInput;
    if(!text) return;
    setLoading(true);
    try {
      const today=new Date().toISOString().split("T")[0];

      const prompt=`You are an expense extraction assistant.
      Extract details in JSON format from the text:"${text}".
      Include:
      -title(short name of expense)
      -amount(in number)
      -category(like food, Travel, etc.)
      -description(short summary)
      -date(use current date:${today})`;

      const response=await ai.models.generateContent({
        model:'gemini-2.0-flash',
        contents:prompt,
      })

      console.log("Raw response:",response.text);

      const cleanedText=(response.text||"")
      .replace(/```json/g,"")
      .replace(/```/g,"")
      .trim();

      const data=JSON.parse(cleanedText);
      console.log("Parsed object:",data);

      const newExpense={
        title:data.title||"Unknown",
        description:data.description||data.category||"No description",
        amount:data.amount||0,
        date:data.date||today,
      };

      setExpenses([...expenses,newExpense]);
      setAiInput("")

    } catch (error) {
      console.log("AI Error",error);
      alert("Something went wrong while processing AI input.")
    }finally{
      setLoading(false);
    }
  }

  const handleVoiceInput=()=>{
    if(!("webkitSpeechRecognition" in window)){
      alert("Voice input not supported in this browser");
      return;
    }
    const recognition=new window.webkitSpeechRecognition();
    recognition.lang='en-IN';
    recognition.interimResults=false;
    recognition.continuous=false;

    recognition.onstart=()=>setListening(true);
    recognition.onend=()=>setListening(false);

    recognition.onresult=(event)=>{
      const transcript=event.results[0][0].transcript;
      setAiInput(transcript);
      handleAddAI(transcript);
    };
    recognition.start();
  }
  return (
    <div className="p-6 max-w-md mx-auto">
      <h1 className="text-2xl font-boldmb-4 text-center">
        AI Expense Tracker(with Gemini+Voice)
      </h1>
      <div className="border p-4 rounded mb-6">
        <h2 className="text-lg font-semibold mb-2">Add Expense with Ai or Voice</h2>
        <input className="border p-2 mb-2 w-full" placeholder="100 biryani" value={aiInput} onChange={(e)=>setAiInput(e.target.value)}/>
        <div className="flex gap-2">
          <button onClick={()=>handleAddAI()}
          disabled={loading}
          className={`${loading?"bg-gray-400":"bg-green-500"} text-white p-2 rounded }`}>
          {loading?"Processing with AI...":"Addwith AI"}
          </button>
          <button onClick={handleVoiceInput}
          disabled={loading}
          className={`${listening?"bg-red-500":"bg-purple-500"} text-white p-2 rounded }`}>
          {listening?"Listening...":"Speak"}
          </button>
        </div>
      </div>
      <div className="border p-4 rounded-md">
        <h2 className="text-lg font-semibold mb-2">Expense List</h2>
        {expenses.length===0?(<p className="text-gray-500 text-sm">No expenses yet.</p>):(
          <ul>
            {expenses.map((exp,i)=>{
              <li key={i} className="border-b py-2">
                <strong>{exp.title}</strong>-Rs{exp.amount} ({exp.date})
                <p className="text-sm text-gray-500">{exp.description}</p>
              </li>
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

export default App;
