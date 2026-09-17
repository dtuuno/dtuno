package com.group09.Server.States;

import com.group09.Server.DependencyContainer;
import com.group09.Server.Util;
import org.jspace.ActualField;


public class DrawState implements State {

    public State handleState(DependencyContainer container) {
        System.out.println("DrawState, Threads:" + Thread.activeCount());
        int currentPlayerIndex = Util.queryCurrentPlayerIndex(container.gameSpace);
        while (!container.uno.hasLegalCard(Util.getCurrentPlayerSpace(container))) {
            listenForDrawCard(container);
            Util.drawCard(container, currentPlayerIndex);
        }
        return new PlayCardState();
    }

    private void listenForDrawCard(DependencyContainer container) {
        try {
            Util.getCurrentPlayerSpace(container).get(new ActualField("drawCard"));
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }
}
