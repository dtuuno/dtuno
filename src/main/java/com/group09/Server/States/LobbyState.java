package com.group09.Server.States;

import com.group09.Server.DependencyContainer;
import com.group09.Server.NotificationService;
import org.jspace.ActualField;
import org.jspace.FormalField;
import org.jspace.Space;
import org.jspace.SpaceRepository;

import java.util.List;

public class LobbyState implements State {

    String lobbyId;
    SpaceRepository repository;

    public LobbyState(String lobbyId, SpaceRepository repository){
        this.lobbyId = lobbyId;
        this.repository = repository;
    }

    public State handleState(DependencyContainer container) {
        createAvailableSpots(container);
        Thread thread = new Thread(()-> {
            this.listenForPlayerJoined(container);
        });
        thread.start();
        Thread chatThread = new Thread(()->{
            this.listenForChatMessage(container);
        });
        chatThread.start();
        while (!hasEnoughPlayers(container)) {
            listenForStart(container);
        }
        while (container.playerSpaces.size() > getPlayerCount(container)) {
            container.playerSpaces.removeLast();
        }
        try
        {
            repository.get("lobbies").get(
                    new ActualField("lobby"),
                    new ActualField(lobbyId),
                    new FormalField(String.class)
            );
        }
        catch (InterruptedException e)
        {
            throw new RuntimeException(e);
        }
        return new InitState();
    }

    private void createAvailableSpots(DependencyContainer container) {
        try {
            for (int i = 0; i < 4; i++) {
                container.gameSpace.put("availableSpot", i);
            }
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }

    private void listenForStart(DependencyContainer container) {
        try {
            container.gameSpace.get(new ActualField("start"), new FormalField(Integer.class));
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    private boolean hasEnoughPlayers(DependencyContainer container) {
        try {
            List<Object[]> results = container.gameSpace.queryAll(
                    new ActualField("availableSpot"),
                    new FormalField(Integer.class)
            );
            System.out.println("LobbyState() - PlayerCount: " + (4 - results.size()));
            return results.size() < 3;
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }

    private void listenForPlayerJoined(DependencyContainer container) {
        try {
            while(!Thread.currentThread().isInterrupted()) {
                Object[] result = container.gameSpace.get(new ActualField("playerJoined"), new FormalField(String.class));
                for (Space playerSpace : container.playerSpaces) {
                    playerSpace.put("playerJoined", (String)result[1]);
                }
            }
        } catch (InterruptedException ignored) {
        }
    }

    private void listenForChatMessage(DependencyContainer container) {
        try {
            while (!Thread.currentThread().isInterrupted()) {
                Object[] result = container.gameSpace.get(
                        new ActualField("chat"),
                        new FormalField(String.class),
                        new FormalField(String.class)
                );
                NotificationService.chatMessage(container.playerSpaces, (String)result[1], (String)result[2]);
            }
        } catch (InterruptedException ignored) {}
    }

    private int getPlayerCount(DependencyContainer container) {
        try {
            List<Object[]> results = container.gameSpace.queryAll(
                    new ActualField("availableSpot"),
                    new FormalField(Integer.class)
            );
            return 4 - results.size();
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }
}
