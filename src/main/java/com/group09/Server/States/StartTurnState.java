package com.group09.Server.States;

import com.group09.Server.DependencyContainer;
import com.group09.Server.Util;
import org.jspace.Space;

public class StartTurnState implements State {

    public State handleState(DependencyContainer container) {
        System.out.println("StartTurnState, Threads:" + Thread.activeCount());
        Space playerSpace = Util.getCurrentPlayerSpace(container);

        if (Util.queryCardsToBeDrawn(container.gameSpace) != 0) {
            System.out.println("Cards to be drawn > 0");
            return new DrawCardsPlayedState();
        }

        if (container.uno.hasLegalCard(playerSpace)) {
            return new PlayCardState();
        }
        return new DrawState();
    }
}
