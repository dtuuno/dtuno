package com.group09.Server.States;

import com.group09.Server.DependencyContainer;
import com.group09.Server.Util;
import com.group09.Uno.Card;
import org.jspace.ActualField;
import org.jspace.FormalField;
import org.jspace.Space;

import java.util.concurrent.CompletableFuture;

public class DrawCardsPlayedState implements State {
    private CompletableFuture<State> race;
    private final Object mutex = new Object();
    private State state;
    public DrawCardsPlayedState() {}

    public State handleState(DependencyContainer container) {
        System.out.println("DrawCardsPlayedState, Threads:" + Thread.activeCount());
        Thread drawThread = new Thread(() -> {
            State result = listenForDrawCards(container);
            if (result != null) {
                synchronized (mutex) {
                    if (state == null) {
                        state = result;
                        mutex.notifyAll();
                    }
                }
            }
        });
        Thread playThread = new Thread(() -> {
            State result = listenForPlayCard(container);
            if (result != null)
            {
                synchronized (mutex)
                {
                    if (state == null)
                    {
                        state = result;
                        mutex.notifyAll();
                    }
                }
            }
        });
        playThread.start();
        drawThread.start();

        synchronized (mutex) {
            while(state == null){
                try
                {
                    mutex.wait();
                }
                catch (InterruptedException e)
                {
                    throw new RuntimeException(e);
                }
            }
        }
        playThread.interrupt();
        drawThread.interrupt();
        try
        {
            playThread.join();
            drawThread.join();
        }
        catch (InterruptedException e)
        {
            throw new RuntimeException(e);
        }

        return state;
    }

    private State listenForDrawCards(DependencyContainer container) {
        try {
            Space currentPlayerSpace = Util.getCurrentPlayerSpace(container);
            currentPlayerSpace.get(new ActualField("drawCard"));
            synchronized (mutex) {
                if (state != null){
                    return null;
                }
                for (int i = 0; i < Util.queryCardsToBeDrawn(container.gameSpace); i++) {
                    Util.drawCard(container, Util.queryCurrentPlayerIndex(container.gameSpace));
                }
                resetCardsToBeDrawn(container.gameSpace);
                return new EndTurnState();
            }
        } catch (InterruptedException ignored) {
            return null;
        }
    }

    private State listenForPlayCard(DependencyContainer container) {
        int currentPlayerIndex = Util.queryCurrentPlayerIndex(container.gameSpace);
        Space currentPlayerSpace = container.playerSpaces.get(currentPlayerIndex);

            try {
                Card playedCard = (Card) currentPlayerSpace.get(new ActualField("playCard"), new FormalField(Card.class))[1];
                System.out.println("PlayedCard: " + playedCard.color + " " + playedCard.value);
                synchronized (mutex) {
                    if (state != null) {
                        return null;
                    }
                    if (container.uno.canPlayInSequence(playedCard)) {
                        Util.playCard(
                                container,
                                Util.queryCurrentPlayerIndex(container.gameSpace),
                                playedCard
                        );
                        return new SequentialPlayState();
                    }
                }
                System.out.println("Illegal card played");
                return new DrawCardsPlayedState();
            } catch (InterruptedException ignored) {
        }
        return null;
    }

    private void resetCardsToBeDrawn(Space gameSpace) throws InterruptedException {
        Util.getCardsToBeDrawn(gameSpace);
        gameSpace.put("cardsToBeDrawn", 0);
    }
}
