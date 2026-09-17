package com.group09.Server.States;

import com.group09.Server.DependencyContainer;
import com.group09.Server.Util;
import com.group09.Uno.Card;
import com.group09.Uno.Color;
import com.group09.Uno.Deck;
import org.jspace.FormalField;
import org.jspace.Space;

public class InitState implements State {

    public State handleState(DependencyContainer container) {
        System.out.println("InitState, Threads:" + Thread.activeCount());
        initDeck(container.deckSpace);
        initCardCount(container.gameSpace);
        dealCards(container);
        drawFirstCard(container);
        startGame(container);
        sendStartSignal(container);
        return new StartTurnState();
    }

    private void initDeck(Space deckSpace) {
        try
        {
            Deck.addDeckToSpace(deckSpace);
        }
        catch (InterruptedException e)
        {
            throw new RuntimeException(e);
        }
    }

    private void initCardCount(Space gameSpace) {
        try {
            for (int i = 0; i < 4; i++) {
                gameSpace.put("cardCount", i, 0);
            }
        }
        catch (InterruptedException e)
        {
            throw new RuntimeException(e);
        }
    }

    private void sendStartSignal(DependencyContainer container) {
        try {
            for (Space personalSpace : container.playerSpaces){
                personalSpace.put("start");
            }
        } catch (InterruptedException ignored) { }
    }

    private void dealCards(DependencyContainer container) {
        for (Space space : container.playerSpaces) {
            int currentPlayerIndex = Util.getPlayerIdFromPlayerSpace(space);
            for (int i = 0; i < 7; i++) {
                Util.drawCard(container, currentPlayerIndex);
            }
        }
    }

    private void drawFirstCard(DependencyContainer container) {
        try {
            Card card = (Card) container.deckSpace.getp(new FormalField(Card.class))[0];
            while (card.color == Color.BLACK) {
                container.deckSpace.put(card);
                card = (Card) container.deckSpace.getp(new FormalField(Card.class))[0];
            }

            container.discardSpace.put(card);
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }

    private void startGame(DependencyContainer container) {
        try {
            container.gameSpace.put("currentPlayer", 0);
            container.gameSpace.put("direction", 1);
            container.gameSpace.put("cardsToBeDrawn", 0);
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }
}
