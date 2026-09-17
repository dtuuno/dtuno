package com.group09.Server.States;

import com.group09.Server.DependencyContainer;
import org.jspace.ActualField;
import org.jspace.FormalField;
import java.util.List;


public class WinState implements State {

    @Override
    public State handleState(DependencyContainer container) {
        try {
            int winner = (Integer) container.gameSpace.query(
                    new ActualField("winner"),
                    new FormalField(Integer.class)
            )[1];

            String winnerName = (String) container.gameSpace.query(
                    new ActualField("playerName"),
                    new ActualField(winner),
                    new FormalField(String.class)
            )[2];

            System.out.println(
                    "Congratulations " + winnerName + "! You have successfully beaten all the other contenders."
            );

            return null;
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }
}
