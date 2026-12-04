-- Persist Gemini Interactions API previous_interaction_id per session
-- Enables server-side chat memory so system_instruction is sent only once per interview
ALTER TABLE interview_sessions
    ADD COLUMN last_interaction_id VARCHAR(255);
