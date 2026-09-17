package com.group09.Server.States;

import com.group09.Server.DependencyContainer;
import com.group09.Server.Util;
import com.group09.Uno.Card;
import org.jspace.ActualField;
import org.jspace.FormalField;
import org.jspace.Space;

import java.util.ArrayList;
import java.util.List;

public class EndTurnState implements State {

    @Override
    public State handleState(DependencyContainer container) {
        System.out.println("EndTurnState, Threads:" + Thread.activeCount());
        var currentPlayerAndDirection = getCurrentPlayerAndDirection(container.gameSpace);
        var playedCards = getPlayedCards(container.gameSpace);
        var nextPlayerAndDirection = container.uno.computeNextPlayer(
                currentPlayerAndDirection[0],
                currentPlayerAndDirection[1],
                playedCards
        );

        updateCurrentPlayerAndDirection(container.gameSpace, container.playerSpaces, nextPlayerAndDirection);

        return new StartTurnState();
    }

    private int[] getCurrentPlayerAndDirection(Space gameSpace) {
        try {
            int currentPlayer = (Integer) gameSpace.get(new ActualField("currentPlayer"), new FormalField(Integer.class))[1];
            int direction = (Integer) gameSpace.get(new ActualField("direction"), new FormalField(Integer.class))[1];
            return new int[]{currentPlayer, direction};
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }

    private List<Card> getPlayedCards(Space gameSpace) {
        try {
            List<Object[]> results = gameSpace.getAll(new ActualField("thisTurn"), new FormalField(Card.class));
            ArrayList<Card> cards = new ArrayList<>();
            for (var result : results) {
                cards.add((Card) result[1]);
            }
            return cards;
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }

    private void updateCurrentPlayerAndDirection(Space gameSpace, List<Space> playerSpaces, int[] directionAndPlayer) {
        updateCurrentPlayerAndDirectionInSpace(gameSpace, directionAndPlayer);
        Util.clearPendingRequests(playerSpaces.get(directionAndPlayer[0]));
        for (Space space : playerSpaces){
            updateCurrentPlayerAndDirectionInSpace(space, directionAndPlayer);
        }
    }

    private void updateCurrentPlayerAndDirectionInSpace(Space space, int[] directionAndPlayer) {
        try {
            space.put("currentPlayer", directionAndPlayer[0]);
            space.put("direction", directionAndPlayer[1]);
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }
}
