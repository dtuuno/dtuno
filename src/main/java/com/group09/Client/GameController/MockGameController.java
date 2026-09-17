package com.group09.Client.GameController;

import com.group09.Client.Navigation.NavigationController;
import com.group09.Uno.*;
import org.jspace.ActualField;
import org.jspace.FormalField;

import java.util.ArrayList;
import java.util.List;
import java.util.function.BiConsumer;
import java.util.function.Consumer;
import java.util.random.RandomGenerator;

public class MockGameController implements GameController {

    private List<Player> players;
    private Card faceUpCard;
    private int myPlayerIndex;
    private List<Card> deck;
    private NavigationController navigationController;
    private Runnable updateView;

    public MockGameController(NavigationController navigationController) {
        createPlayers();
        populateDeck();

        for (Player player : players) {
            drawHand(player);
        }

        faceUpCard = deck.remove(RandomGenerator.getDefault().nextInt(deck.size()));
        myPlayerIndex = 0;
        this.navigationController = navigationController;
    }

    @Override
    public int getCurrentPlayer() {
        return 0;
    }

    @Override
    public int getMyPlayerId() {
        return 0;
    }

    public void setCallback(Runnable function) {
        updateView = function;
    }

    public Player getPlayer(int playerID) {
        return players.get(playerID);
    }

    public Card getFaceUpCard() {
        return faceUpCard;
    }

    public Player getMyPlayer() {
        return players.get(myPlayerIndex);
    }

    public int getPlayersSize() {
        return players.size();
    }

    public int getDeckSize() {
        return deck.size();
    }

    public boolean playCard(int cardIndex) {
        List<Card> hand = getMyPlayerHand();
        if (cardIndex < 0 || cardIndex >= hand.size()) {
            return false;
        }
        Card card = hand.get(cardIndex);
        if (!canPlayCard(card)) {
            return false;
        }

        faceUpCard = hand.remove(cardIndex);

        if (card.color == Color.BLACK) {
            navigationController.showColorPicker(this);
        } else if (updateView != null) {
            updateView.run();
        }
        return true;
    }

    public void drawCard() {
        var player = getMyPlayer();
        List<Card> hand = player.getHand();
        int cardIndex = RandomGenerator.getDefault().nextInt(deck.size());
        hand.add(deck.remove(cardIndex));
        player.setHand(hand);
    }

    public void uno() {
        System.out.println("UNO!!!!");
    }

    public boolean canPlayCard(Card card) {
        if (faceUpCard == null) {
            return true;
        }
        return faceUpCard.color == card.color || faceUpCard.value == card.value || card.color == Color.BLACK;
    }

    public void finishedTurn() {}

    public int getOpponentHandSize(int playerID) {
        return getPlayer(playerID).getHand().size();
    }

    public List<Player> getOpponentPlayers() {
        List<Player> opponentPlayers = new ArrayList<>();
        for (var player : players) {
            if (player.getPlayerID() != myPlayerIndex) {
                opponentPlayers.add(player);
            }
        }
        return opponentPlayers;
    }

    public void pickColor(Color color) {
        if (updateView == null) {
            System.err.println("You need to set update view you idiot!");
            return;
        }
        faceUpCard.color = color;
        updateView.run();
    }

    @Override
    public void setOpponentDrawCallback(Consumer<Integer> callback) {

    }

    @Override
    public void setOpponentPlayCallback(BiConsumer<Integer, Card> callback) {

    }
    public void setWinCallback(Consumer<Player> callback){

    }

    @Override
    public void setUnoShoutCallback(Consumer<String> callback) {

    }


    private void populateDeck() {
        deck = new ArrayList<>();
        deck.addAll(Deck.getCardsInColor(Color.YELLOW));
        deck.addAll(Deck.getCardsInColor(Color.RED));
        deck.addAll(Deck.getCardsInColor(Color.BLUE));
        deck.addAll(Deck.getCardsInColor(Color.GREEN));
        deck.addAll(Deck.getCardsInColor(Color.BLACK));
    }

    private void createPlayers() {
        players = new ArrayList<>();
        players.add(new Player(0, "Hello there"));
        players.add(new Player(1, "General Kenobi"));
        players.add(new Player(2, "Harry Potter"));
        players.add(new Player(3, "Ron Weasley"));
    }

    private void drawHand(Player player) {
        List<Card> hand = new ArrayList<>();
        for (int i = 0; i < 7; i++) {
            hand.add(deck.remove(RandomGenerator.getDefault().nextInt(deck.size())));
        }
        player.setHand(hand);
    }

    public List<Card> getMyPlayerHand() {
        return getMyPlayer().getHand();
    }
}
