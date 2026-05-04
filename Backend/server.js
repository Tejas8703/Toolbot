import 'dotenv/config';
import { GoogleGenAI, Type } from '@google/genai';
import express from 'express';
import cors from 'cors';

const app = express();
app.use(express.json());
app.use(cors());

const ai = new GoogleGenAI({});

// ── TOOL FUNCTIONS ────────────────────────────────────────────────

async function cryptoCurrency({ coin }) {
    const response = await fetch(
        `${process.env.COINGECKO_API_URL}?vs_currency=inr&ids=${coin}`
    );
    const data = await response.json();
    return JSON.stringify(data);
}

async function weatherInformation({ city }) {
    const response = await fetch(
        `${process.env.WEATHER_API_URL}?key=${process.env.WEATHER_API_KEY}&q=${city}&aqi=no`
    );
    const data = await response.json();
    return JSON.stringify(data);
}

// ── TOOL DEFINITIONS ──────────

const tools = [
    {
        functionDeclarations: [
            {
                name: "cryptoCurrency",
                description: "Gives the current price of a cryptocurrency in INR",
                parameters: {
                    type: Type.OBJECT,
                    properties: {
                        coin: {
                            type: Type.STRING,
                            description: "The coin id, e.g. bitcoin, ethereum, solana"
                        }
                    },
                    required: ['coin']
                }
            },
            {
                name: "weatherInformation",
                description: "Gives current weather for a city",
                parameters: {
                    type: Type.OBJECT,
                    properties: {
                        city: {
                            type: Type.STRING,
                            description: "Name of the city, e.g. Mumbai, Nashik"
                        }
                    },
                    required: ['city']
                }
            }
        ]
    }
];

const toolFunction = {
    "cryptoCurrency": cryptoCurrency,
    "weatherInformation": weatherInformation
};

// ── CHAT SESSION (Global state to remember the conversation) ────
const chat = ai.chats.create({
    model: "gemini-2.5-flash-lite",
    config: { tools }
});

// ── ROUTES ────────────────────────────────────────────────────────
app.post('/chat', async (req, res) => {
    const { message } = req.body;

    if (!message) {
        return res.status(400).json({ error: "Message is required" });
    }

    try {
        let currentMessage = message;

        // Start the AI Agent loop
        while (true) {
            const result = await chat.sendMessage({ message: currentMessage });

            // Case 1: Gemini wants to use a tool
            if (result.functionCalls && result.functionCalls.length > 0) {
                const { name, args } = result.functionCalls[0];
                console.log(`Gemini is calling tool: ${name}(`, args, `)`);

                // Run the actual function
                const toolResult = await toolFunction[name](args);

                // Pass the tool response back to Gemini in the next loop iteration
                currentMessage = [{
                    functionResponse: {
                        name,
                        response: { result: toolResult }
                    }
                }];
            }
            // Case 2: Gemini has a final text answer
            else {
                console.log("Gemini replied:", result.text);

                // Send response to the frontend
                return res.json({ reply: result.text });
            }
        }

    } catch (err) {
        console.error("Error in chat endpoint:", err);
        res.status(500).json({
            error: "Something went wrong"
        });
    }
});

app.listen(3000, () => console.log('Server running on http://localhost:3000'));