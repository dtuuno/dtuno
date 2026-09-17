package com.group09.Client;

import com.group09.Client.GameController.GameController;
import com.group09.Client.GameController.GameControllerImpl;
import com.group09.Client.Model.ChatMessage;
import com.group09.Client.Model.Lobby;
import com.group09.Client.Navigation.NavigationController;
import javafx.application.Platform;
import javafx.collections.ObservableList;
import org.jspace.ActualField;
import org.jspace.FormalField;
import org.jspace.RemoteSpace;
import org.jspace.Space;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public class MenuController {

    private final String URI = "tcp://127.0.0.1:19999/";
    private final String URIEND = "?keep";
    private NavigationController navigationController;

    Thread startListener;

    private Space lobbiesSpace;
    private Space lobbySpace;
    private Space playerSpace;
    private int myPlayerId = -1;
    private String myPlayerName;

    public MenuController(NavigationController navigationController) {
        try {
            lobbiesSpace = new RemoteSpace(URI + "lobbies" +URIEND);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
        this.navigationController = navigationController;
    }

    public void createLobby(String lobbyName, String playerName) {
        try {
            String lobbyId = UUID.randomUUID().toString();
            lobbiesSpace.put("createLobby", lobbyId, lobbyName);
            joinLobby(lobbyId, playerName);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    public void joinLobby(String lobbyId, String playerName) {
        try {
            lobbiesSpace.query(new ActualField("lobby"), new ActualField(lobbyId), new FormalField(String.class));
            lobbySpace = new RemoteSpace(URI + lobbyId + URIEND);
            var result = lobbySpace.get(new ActualField("availableSpot"), new FormalField(Integer.class));
            myPlayerId = (Integer) result[1];
            myPlayerName = playerName;
            playerSpace = new RemoteSpace(URI + lobbyId + myPlayerId + URIEND);
            lobbySpace.put("playerJoined", playerName);
            playerSpace.put("playerId", myPlayerId);
            lobbySpace.put("playerName", myPlayerId, playerName);
            startListener = new Thread(()->{
                listenForStart(lobbyId);
            });
            startListener.start();
            navigationController.showLobby(this,myPlayerId == 0);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    public void leaveLobby () {
        startListener.interrupt();
        lobbySpace = null;
        myPlayerId = -1;
        navigationController.showStartscreen();
    }

    public List<Lobby> getLobbies() {
        try {
            List<Lobby> lobbies = new ArrayList<>();
            List<Object[]> result = lobbiesSpace.queryAll(
                    new ActualField("lobby"),
                    new FormalField(String.class),
                    new FormalField(String.class)
            );
            for (Object[] row : result) {
                Lobby lobby = new Lobby((String)row[1], (String)row[2]);
                lobbies.add(lobby);
            }
            return lobbies;
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }

    public void startGame() {
        try {
            lobbySpace.put("start", myPlayerId);
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }

    private void listenForStart(String lobbyId) {
        while (!Thread.currentThread().isInterrupted()) {
            try {
                playerSpace.get(new ActualField("start"));
                navigationController.showGame(buildGameController(lobbyId));
            } catch (InterruptedException ignored) {
            }
        }
    }

    public void sendChat(String message) {
        try {
            lobbySpace.put("chat", message, myPlayerName);
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }

    public void keepChatUpdated(ObservableList<ChatMessage> messages) {
        Thread thread = new Thread(()->{
           while (!Thread.currentThread().isInterrupted()) {
               try {
                   Object[] result = playerSpace.get(
                           new ActualField("chat"),
                           new FormalField(String.class),
                           new FormalField(String.class)
                   );

                   var message = new ChatMessage((String)result[1], (String)result[2]);
                   Platform.runLater(()-> messages.add(message));
               } catch (InterruptedException e) {
                   throw new RuntimeException(e);
               }
           }
        });
        thread.start();
    }

    public void keepPlayerListUpdated(ObservableList<String> playerList) {
        Thread thread = new Thread(()-> {
            while (!Thread.currentThread().isInterrupted()) {
                try {
                    Object[] result = playerSpace.get(new ActualField("playerJoined"), new FormalField(String.class));
                    Platform.runLater(()-> {
                        playerList.add((String) result[1]);
                    });

                }
                catch (InterruptedException e)
                {
                    throw new RuntimeException(e);
                }

            }
        });
        thread.start();
    }

    public String getPlayerName() {
        return myPlayerName;
    }

    public GameController buildGameController(String lobbyId) {
        try {
            Space deckSpace = new RemoteSpace(URI + lobbyId + "deck" + URIEND);
            Space discardSpace = new RemoteSpace(URI + lobbyId + "discard" + URIEND);
            return new GameControllerImpl(deckSpace, lobbySpace, discardSpace, playerSpace, myPlayerId, navigationController);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }
}
