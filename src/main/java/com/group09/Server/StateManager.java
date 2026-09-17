package com.group09.Server;

import com.group09.Server.States.InitState;
import com.group09.Server.States.LobbyState;
import com.group09.Server.States.StartTurnState;
import com.group09.Server.States.State;
import com.group09.Uno.Uno;
import org.jspace.*;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

public class StateManager {

    private DependencyContainer container;

    private State state;

    public StateManager(String lobbyId, String lobbyName, SpaceRepository repository) {
        var gameSpace = new SequentialSpace();
        repository.add(lobbyId, gameSpace);

        var deckSpace = new RandomSpace();
        repository.add(lobbyId + "deck", deckSpace);

        var discardSpace = new StackSpace();
        repository.add(lobbyId + "discard", discardSpace);

        List<Space> playerSpaces = new ArrayList<>();
        for (int i = 0; i < 4; i++) {
            playerSpaces.add(new SequentialSpace());
            repository.add(lobbyId + i, playerSpaces.get(i));
        }


        container = new DependencyContainer(gameSpace, deckSpace, discardSpace, playerSpaces, new Uno(gameSpace, discardSpace));
        this.state = new LobbyState(lobbyId, repository);
    }

    public void start() {
        while (!Thread.currentThread().isInterrupted()) {
            state = state.handleState(container);
        }
    }
}
