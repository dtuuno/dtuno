package com.group09.Server.States;

import com.group09.Server.DependencyContainer;
import com.group09.Server.Util;
import com.group09.Uno.Card;
import org.jspace.ActualField;
import org.jspace.FormalField;
import org.jspace.Space;

public class PlayCardState implements State {

    public State handleState(DependencyContainer container) {
        System.out.println("PlayCardState, Threads:" + Thread.activeCount());
        int currentPlayer = Util.queryCurrentPlayerIndex(container.gameSpace);
        boolean legalCardPlayed = false;
        while (!legalCardPlayed) {
            legalCardPlayed = listenForCardPlayed(container);
        }
        if (container.uno.checkWin(container.playerSpaces.get(currentPlayer))) {
            try {
                container.gameSpace.put("winner", currentPlayer);
            } catch (InterruptedException e) {
                throw new RuntimeException(e);
            }
            return new WinState();
        }
        return new SequentialPlayState();
    }

    private boolean listenForCardPlayed(DependencyContainer container) {
        int currentPlayer = Util.queryCurrentPlayerIndex(container.gameSpace);
        System.out.println("Current player: " + currentPlayer);
        Space currentPlayerSpace = container.playerSpaces.get(currentPlayer);
        try {
            Card playedCard = (Card) currentPlayerSpace.get(new ActualField("playCard"), new FormalField(Card.class))[1];
            System.out.println("PlayedCard: " + playedCard.color + " " + playedCard.value);
            if (container.uno.canPlayCard(playedCard)) {
                Util.playCard(
                        container,
                        currentPlayer,
                        playedCard
                );
                return true;
            }
            System.out.println("Illegal card played");
            return false;
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }
}
