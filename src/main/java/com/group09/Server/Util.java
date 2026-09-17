package com.group09.Server;

import com.group09.Uno.Card;
import com.group09.Uno.Color;
import com.group09.Uno.Player;
import com.group09.Uno.Value;
import org.jspace.ActualField;
import org.jspace.FormalField;
import org.jspace.Space;

import java.util.ArrayList;
import java.util.List;

public class Util {

    public static void drawCard(DependencyContainer container, int playerId) {
        try {
            Object[] result = container.deckSpace.getp(new FormalField(Card.class));
            if (result.length == 1) {
                shuffleDiscardIntoDeck(container.deckSpace, container.discardSpace);
            }
            Card card = (Card) result[0];
            container.playerSpaces.get(playerId).put("cards", card);
            updateCardCountInSpace(container.gameSpace, playerId, 1);
            NotificationService.drawnCard(container.playerSpaces, playerId);
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }

    public static int queryCurrentPlayerIndex(Space gameSpace) {
        try{
            return (int) gameSpace.query(new ActualField("currentPlayer"), new FormalField(Integer.class))[1];
        }
        catch (Exception e){
            throw new RuntimeException(e);
        }
    }

    public static Space getCurrentPlayerSpace(DependencyContainer container) {
        int playerIndex = queryCurrentPlayerIndex(container.gameSpace);
        return container.playerSpaces.get(playerIndex);
    }

    private static void shuffleDiscardIntoDeck(Space deckSpace, Space discardSpace) {
        try {
            List<Object[]> result = discardSpace.getAll(new FormalField(Card.class));
            Card firstCard = null;
            for (Object[] row : result) {

                Card card = (Card) row[0];
                if (firstCard == null) {
                    firstCard = card;
                    continue;
                }
                card.resetCardForDeck();
                deckSpace.put(card);
            }
            discardSpace.put(firstCard);
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }

    private static void updateCardCountInSpace(Space gameSpace, int playerId, int deltaCardCount) {
        try {
            Object[] result = gameSpace.getp(new ActualField("cardCount"), new ActualField(playerId), new FormalField(Integer.class));
            int cardCount = 0;
            if (result.length != 0) {
                cardCount = (Integer) result[2] + deltaCardCount;
            }
            gameSpace.put("cardCount", playerId, cardCount);
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }
    public static int getPlayerIdFromPlayerSpace(Space playerSpace) {
        try {
            return (int) playerSpace.query(new ActualField("playerId"), new FormalField(Integer.class))[1];
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }

    public static void playCard(DependencyContainer container, int playerId, Card card) {
        try {
            System.out.println("Server recieved playCard: " + card.color + " " + card.value);
            if (card.value != Value.CHOOSE_COLOR && card.value != Value.DRAW_FOUR) {
                Object[] result = container.playerSpaces.get(playerId).getp(new ActualField("cards"), new ActualField(card));
                if (result == null || result.length == 0) {
                    throw new RuntimeException("playCard returned null");
                }
            }
            else {
                playBlackCard(container, playerId, card);
            }
            container.discardSpace.put(card);
            container.gameSpace.put("thisTurn",card);
            if (card.value.getCardsToBeDrawn() != 0) {
                updateCardsToBeDrawn(container.gameSpace, card);
            }
            updateCardCountInSpace(container.gameSpace, playerId, -1);
            NotificationService.playedCard(container.playerSpaces, playerId, card);
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }

    private static void playBlackCard(DependencyContainer container, int playerId, Card card) throws InterruptedException {
        Card lookupCard = new Card(Color.BLACK, card.value);
        Object[] result = container.playerSpaces.get(playerId).getp(new ActualField("cards"), new ActualField(lookupCard));
        if (result == null || result.length == 0) {
            throw new RuntimeException("blackCard returned null");
        }
    }

    private static void updateCardsToBeDrawn(Space gameSpace, Card card) {
        try {
            int currentCount = getCardsToBeDrawn(gameSpace);
            currentCount += card.value.getCardsToBeDrawn();
            gameSpace.put("cardsToBeDrawn", currentCount);
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }

    public static int getCardsToBeDrawn(Space gameSpace) {
        try {
            return (int) gameSpace.get(new ActualField("cardsToBeDrawn"), new FormalField(Integer.class))[1];
        }
        catch (Exception e){
            throw new RuntimeException(e);
        }
    }

    public static int queryCardsToBeDrawn(Space gameSpace){
        try {
            return (int) gameSpace.query(new ActualField("cardsToBeDrawn"), new FormalField(Integer.class))[1];
        }
        catch (Exception e){
            throw new RuntimeException(e);
        }
    }

    public static List<Card> queryPlayerCards(Space playerSpace) {
        try {
            List<Object[]> results = playerSpace.queryAll(new ActualField("cards"), new FormalField(Card.class));
            List<Card> cards = new ArrayList<>();
            for (var result : results) {
                cards.add((Card) result[1]);
            }
            return cards;
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }

    public static void shoutUno(DependencyContainer container, int playerId) {
        try {
            NotificationService.shoutUno(container.playerSpaces, playerId);

        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    public static void clearPendingRequests(Space playerSpace) {
        try {
            playerSpace.getAll(new ActualField("drawCard"));
            playerSpace.getAll(new ActualField("playCard"), new FormalField(Card.class));
            playerSpace.getAll(new ActualField("finishedTurn"));
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new RuntimeException(e);
        }
    }
}
