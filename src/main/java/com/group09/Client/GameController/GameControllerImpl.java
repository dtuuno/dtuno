package com.group09.Client.GameController;

import com.group09.Client.Navigation.NavigationController;
import com.group09.Uno.*;
import javafx.application.Platform;
import org.jspace.ActualField;
import org.jspace.FormalField;
import org.jspace.Space;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.function.BiConsumer;
import java.util.function.Consumer;

public class GameControllerImpl implements GameController {
    private Space deckSpace;
    private Space gameSpace;
    private Space playerSpace;
    private int myPlayerId;
    private Uno uno;
    private Runnable updateView;
    private NavigationController navigationController;
    private Card cardToPlay;
    private int currentPlayer;

    List<Thread> threads;

    private int direction;

    private Consumer<Integer> opponentDrawCallback;
    private BiConsumer<Integer, Card> opponentPlayCallback;
    private Integer winnerId = null;
    private Consumer<Player> winCallback;
    private boolean unoShouted = false;
    private Consumer<String> unoShoutCallback;


    public GameControllerImpl(
            Space deckSpace,
            Space gameSpace,
            Space discardSpace,
            Space playerSpace,
            int myPlayerId,
            NavigationController navigationController
    ) {
        this.deckSpace = deckSpace;
        this.gameSpace = gameSpace;
        this.playerSpace = playerSpace;
        this.myPlayerId = myPlayerId;
        this.uno = new Uno(gameSpace, discardSpace);
        this.navigationController = navigationController;
        this.threads = new ArrayList<>();
        listenForUpdates();
    }

    public void setCallback(Runnable function) {
        updateView = function;
    }

    public void setOpponentDrawCallback(Consumer<Integer> callback) {
        this.opponentDrawCallback = callback;
    }
    public void setOpponentPlayCallback(BiConsumer<Integer, Card> callback) {
        this.opponentPlayCallback = callback;
    }

    public void setUnoShoutCallback(Consumer<String> callback) {
        this.unoShoutCallback = callback;
    }


    public int getCurrentPlayer() {
        return currentPlayer;
    }

    public void setWinCallback(Consumer<Player> callback) {
        this.winCallback = callback;
    }


    private void listenForUpdates() {
        threads.add(new Thread(this::listenForPlayedCard));
        threads.add(new Thread(this::listenForDrewCard));
        threads.add(new Thread(this::listenForUno));
        threads.add(new Thread(this::listenForCurrentPlayerChange));
        threads.add(new Thread(this::listenForDirectionChange));
        threads.add(new Thread(this::listenForWin));
        for (Thread thread : threads) {
            thread.start();
        }
    }

    private void listenForPlayedCard() {
        while (!Thread.currentThread().isInterrupted()) {
            try {
                Object[] playedCard = playerSpace.get(
                        new ActualField("playedCard"),
                        new FormalField(Integer.class),
                        new FormalField(Card.class)
                );

                int playerId = (Integer) playedCard[1];
                Card card = (Card) playedCard[2];
                handlePlayedCard(playerId, card);
            } catch (InterruptedException e) {
                break;
            }
        }
    }

    private void listenForDrewCard(){
        while (!Thread.currentThread().isInterrupted()) {
            try {
                Object[] drewCard = playerSpace.get(new ActualField("drewCard"), new FormalField(Integer.class));
                int playerId = (Integer) drewCard[1];

                handlePlayerDrewCard(playerId);
            } catch (InterruptedException e) {
                System.out.println("Stopped listening for drewCard");
                Thread.currentThread().interrupt();
            }
        }
    }

    private void listenForUno() {
        while (!Thread.currentThread().isInterrupted()) {
            try {
                var unoShout = playerSpace.get(new ActualField("shoutUno"), new FormalField(Integer.class));

                int playerId = (Integer) unoShout[1];
                handleUno(playerId);
            } catch (InterruptedException e){
            }
        }
    }

    private void listenForWin() {
        while (!Thread.currentThread().isInterrupted()) {
            try {
                Object[] result = gameSpace.query(
                        new ActualField("winner"),
                        new FormalField(Integer.class)
                );

                winnerId = (Integer) result[1];
                Player winner = getPlayer(winnerId);

                if (winner == null) {
                    return;
                }

                navigationController.showWinnerPopup(winner);
                stopAllListeners();
                return;
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }
    }


    private void listenForCurrentPlayerChange() {
        while (!Thread.currentThread().isInterrupted()) {
            try {
                var result = playerSpace.get(new ActualField("currentPlayer"), new FormalField(Integer.class));
                currentPlayer = (Integer) result[1];
                Platform.runLater(updateView);
            } catch (InterruptedException e) {
                System.out.println("Stopped listening for Current Player Changes");
                Thread.currentThread().interrupt();
            }
        }
    }

    private void listenForDirectionChange() {
        while(!Thread.currentThread().isInterrupted()) {
            try {
                var result = playerSpace.get(new ActualField("direction"), new FormalField(Integer.class));
                direction = (Integer) result[1];
            } catch (InterruptedException e) {
                System.out.println("Stopped listening for direction changes");
                Thread.currentThread().interrupt();
            }
        }
    }
    public Card getFaceUpCard() {
        return uno.getFaceUpCard();
    }

    public int getPlayersSize() {
        return uno.getPlayers().size();
    }

    public int getDeckSize() {
        try {
            List<Object[]> deck = deckSpace.queryAll(new FormalField(Card.class));
            return deck.size();
        } catch (InterruptedException e) {
            e.printStackTrace();
        }
        return 0;
    }

    public boolean playCard(int cardIndex) {
        List<Card> hand = getMyPlayerHand();
        if (cardIndex < 0 || cardIndex >= hand.size()) {
            return false;
        }
        cardToPlay = hand.get(cardIndex);

        boolean firstCardThisTurn;
        try {
            firstCardThisTurn = gameSpace.queryp(new ActualField("thisTurn"), new FormalField(Card.class)) == null;
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }

        if (firstCardThisTurn) {
            if (!uno.canPlayCard(cardToPlay) || !uno.canPlayCardIfDrawCard(cardToPlay)) {
                cardToPlay = null;
                return false;
            }
        } else {
            if (!uno.canPlayInSequence(cardToPlay)) {
                cardToPlay = null;
                return false;
            }
        }

        if (!isPlayersTurn()) {
            cardToPlay = null;
            return false;
        }

        if (cardToPlay.color == Color.BLACK) {
            navigationController.showColorPicker(this);
        }

        try {
            playerSpace.put("playCard", cardToPlay);
            cardToPlay = null;
            return true;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new RuntimeException(e);
        }
    }

    public void drawCard() {
        if (!isPlayersTurn()) {
            return;
        }
        try {
            playerSpace.put("drawCard");
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }

    public void uno() {
        try {
            if(unoShouted == false) {
                playerSpace.put("shoutUno");
                handleUno(myPlayerId);
            }
            unoShouted = true;
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }

    public boolean canPlayCard(Card card) {
        try {
            boolean firstCardThisTurn = gameSpace.queryp(new ActualField("thisTurn"), new FormalField(Card.class)) == null;
            if (firstCardThisTurn) {
                return isPlayersTurn() && uno.canPlayCard(card) && uno.canPlayCardIfDrawCard(card);
            } else {
                return isPlayersTurn() && uno.canPlayInSequence(card);
            }
        }
        catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }

    public void finishedTurn() {
        if (!isPlayersTurn()) {
            return;
        }

        try {
            playerSpace.put("finishedTurn");
            updateView.run();

            unoShouted = false;

        } catch (InterruptedException e) {
            e.printStackTrace();
        }
    }


    public int getOpponentHandSize(int playerId) {
        try {
            Object[] count = gameSpace.query(new ActualField("cardCount"), new ActualField(playerId), new FormalField(Integer.class));
            System.out.println("Opponent hand size: " + count[2].toString());
            return Integer.parseInt(count[2].toString());
        } catch (InterruptedException e) {
            e.printStackTrace();
        }
        return 0;
    }

    public List<Player> getOpponentPlayers() {
        List<Player> opponentPlayers = new ArrayList<>();
        for (var player : uno.getPlayers()) {
            if (player.getPlayerID() != myPlayerId) {
                opponentPlayers.add(player);
            }
        }
        return opponentPlayers;
    }

    public List<Card> getMyPlayerHand() {
        try {
            List<Object[]> hand = playerSpace.queryAll(
                    new ActualField("cards"),
                    new FormalField(Card.class)
            );

            List<Card> cards = new ArrayList<>();
            for (Object[] card : hand) {
                cards.add((Card) card[1]);
            }
            cards.sort(Comparator.comparingInt((Card c) -> c.color.ordinal())
                    .thenComparingInt(c -> c.value.ordinal()));
            return cards;
        } catch (InterruptedException e) {
            e.printStackTrace();
        }
        return new ArrayList<>();
    }

    public void pickColor(Color color) {
        cardToPlay.color = color;
        updateView.run();
    }

    public int getMyPlayerId() {
        return myPlayerId;
    }

    private Player getPlayer(int playerID) {
        var players = uno.getPlayers();
        for (var player : players) {
            if (player.getPlayerID() == playerID) {
                return player;
            }
        }
        return null;
    }

    private void handlePlayedCard(int playerId, Card card) {
        System.out.println("Player " + playerId + " played " + card.color + " " + card.value);

        if (playerId == myPlayerId) {
            Platform.runLater(updateView);
        } else if (opponentPlayCallback != null) {
            Platform.runLater(() -> opponentPlayCallback.accept(playerId, card));
        }
    }

    private void handlePlayerDrewCard(int playerId) {
        if(playerId == myPlayerId) {
            return;
        }
        if (opponentDrawCallback != null) {
            Platform.runLater(() -> opponentDrawCallback.accept(playerId));
        }
    }

    private void handleUno(int playerId) {
        Player player = getPlayer(playerId);
        System.out.println("Player " + playerId + " shouted uno");
        if (player != null) {

            Platform.runLater(() -> {
                if (player != null && unoShoutCallback != null) {
                    unoShoutCallback.accept(player.getPlayerName());
                }
            });
        }
    }

    private boolean isPlayersTurn() {
        try {
            Object[] result = gameSpace.query(new ActualField("currentPlayer"), new FormalField(Integer.class));
            return (Integer) result[1] == myPlayerId;
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }
    private void stopAllListeners() {
        try {
            for (Thread thread : threads) {
                thread.interrupt();
                thread.join();
            }
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }
}
