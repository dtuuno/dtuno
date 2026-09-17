package com.group09.Client.Model;

public class ChatMessage {
    public final String message;
    public final String sender;

    public ChatMessage(String message, String sender) {
        this.message = message;
        this.sender = sender;
    }
}
