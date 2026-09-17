package com.group09.Server.States;

import com.group09.Server.DependencyContainer;
import com.group09.Server.Util;
import com.group09.Uno.Card;
import org.jspace.ActualField;
import org.jspace.FormalField;
import org.jspace.Space;

public class SequentialPlayState implements State {
    private final Object mutex = new Object();
    private boolean winDetected = false;
    private boolean unoShoutedThisTurn = false;

    public State handleState(DependencyContainer container) {
        System.out.println("SequentialPlayState, Threads:" + Thread.activeCount());

        Thread cardPlayThread = new Thread(() -> listenForCardPlays(container));
        cardPlayThread.start();

        Thread unoThread = new Thread(() -> listenForUno(container));
        unoThread.start();

        listenForEndTurn(container);

        synchronized (mutex) {
            cardPlayThread.interrupt();
            unoThread.interrupt();
            try
            {
                cardPlayThread.join();
                unoThread.join();
            }
            catch (InterruptedException e)
            {
                throw new RuntimeException(e);
            }

            if (winDetected) {
                try {
                    container.gameSpace.put("winner", Util.queryCurrentPlayerIndex(container.gameSpace));
                } catch (InterruptedException e) {
                    throw new RuntimeException(e);
                }
                return new WinState();
            }

            return new EndTurnState();
        }
    }

    private void listenForUno(DependencyContainer container) {
        int playerIndex = Util.queryCurrentPlayerIndex(container.gameSpace);
        Space playerSpace = container.playerSpaces.get(playerIndex);

        while (!Thread.currentThread().isInterrupted()) {
            try {
                playerSpace.get(new ActualField("shoutUno"));

                Util.shoutUno(container, playerIndex);

                synchronized (mutex) {
                    unoShoutedThisTurn = true;
                }

            } catch (InterruptedException e) {
                break;
            }
        }
    }

    private void listenForEndTurn(DependencyContainer container) {
        try {
            int playerIndex = Util.queryCurrentPlayerIndex(container.gameSpace);
            Space playerSpace = container.playerSpaces.get(playerIndex);

            playerSpace.get(new ActualField("finishedTurn"));

            int remainingCards = playerSpace.queryAll(new ActualField("cards"), new FormalField(Card.class)).size();

            if (remainingCards == 1) {
                synchronized (mutex) {
                    if (!unoShoutedThisTurn) {
                        Util.drawCard(container, playerIndex);
                        Util.drawCard(container, playerIndex);
                    }
                    unoShoutedThisTurn = false;
                }
            }

        } catch(Exception e) {
            throw new RuntimeException(e);
        }
    }

    private void listenForCardPlays(DependencyContainer container) {
        while (true) {
            try {
                Space currentPlayerSpace = Util.getCurrentPlayerSpace(container);
                Object[] result = currentPlayerSpace.get(new ActualField("playCard"), new FormalField(Card.class));

                synchronized (mutex) {
                    Card card = (Card) result[1];
                    int playerIndex = Util.queryCurrentPlayerIndex(container.gameSpace);

                    if (container.uno.canPlayInSequence(card)) {
                        Util.playCard(container, playerIndex, card);

                        if (container.uno.checkWin(container.playerSpaces.get(playerIndex))) {
                            winDetected = true;
                            return;
                        }
                    }
                }
            } catch (Exception ignored) {
                break;
            }
        }
    }
}