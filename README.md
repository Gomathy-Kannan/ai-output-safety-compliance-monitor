# AI Output Safety & Compliance Decisioning Monitor

A real-time safety decisioning tool that evaluates AI-generated outputs against configurable policy rules and classifies responses as Safe, Needs Review, or Block.

## Why I Built This

I built this to understand what a safety decisioning platform feels like from the operator’s perspective: the tradeoffs between precision and recall, how explainability drives trust in review workflows, and how policy governance needs to be configurable without requiring engineering support.

## Key Features

- Paste AI-generated text for evaluation
- Configurable policy rules for toxicity, PII, restricted topics, and confidence thresholds
- Safety decisioning: Safe / Needs Review / Block
- Confidence score and explainable reasoning
- Human override with reason capture
- Audit log of all decisions
- Dashboard showing flag rate, block rate, override rate, and rule trigger frequency

## Product Thinking

This project mirrors patterns used in AI safety, compliance, fraud, and risk decisioning systems:

- Policy rule engine
- Human-in-the-loop review
- Explainability for operator trust
- Auditability and governance
- Decision metrics and operational feedback loops

## Tech Stack

- Frontend: React / Replit
- Backend: Node.js or Python
- Data: Local storage or lightweight database
- AI/Rules: Configurable rule-based scoring logic

## Demo


(https://ai-compliance-monitor-gomsg3.replit.app)
## Screenshots

![image](image.png)
![image](image_2.png)
![image](image_3.png)
![image](image_4.png)