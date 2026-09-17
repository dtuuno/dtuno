package com.group09.Server;

import com.group09.Uno.Card;
import org.jspace.Space;

import java.util.List;

public class NotificationService {
    public static void drawnCard(List<Space> playerSpaces, int playerId) {
        simpleNotification(playerSpaces, playerId, "drewCard");
    }

    public static void playedCard(List<Space> playerSpaces, int playerId, Card card) {
        for (int i = 0; i < playerSpaces.size(); i++) {
            try {
                playerSpaces.get(i).put("playedCard", playerId, card);
            } catch (InterruptedException e) {
                throw new RuntimeException(e);
            }
        }
    }

    public static void turnFinished(List<Space> playerSpaces, int playerId) {
        simpleNotification(playerSpaces, playerId, "turnFinished");
    }

    public static void shoutUno(List<Space> playerSpaces, int playerId) {
        simpleNotification(playerSpaces, playerId, "shoutUno");
    }

    public static void chatMessage(List<Space> playerSpaces, String message, String playerName) {
        for (int i = 0; i < playerSpaces.size(); i++) {
            try {
                playerSpaces.get(i).put("chat", message, playerName);
            } catch (InterruptedException e) {
                throw new RuntimeException(e);
            }
        }
    }

    private static void simpleNotification(List<Space> playerSpaces, int playerId, String message) {
        for (int i = 0; i < playerSpaces.size(); i++) {
            if (i == playerId) {
                continue;
            }

            try {
                playerSpaces.get(i).put(message, playerId);
            } catch (InterruptedException e) {
                throw new RuntimeException(e);
            }
        }
    }
}
