package com.group09.Client.GameController;

import com.group09.Uno.Card;
import com.group09.Uno.Color;
import com.group09.Uno.Player;
import com.group09.Uno.Uno;

import java.util.List;
import java.util.function.Consumer;

public interface GameController {

    int getCurrentPlayer();

    int getMyPlayerId();

    void setCallback(Runnable function);

    Card getFaceUpCard();

    int getPlayersSize();

    int getDeckSize();

    boolean playCard(int cardIndex);

    void drawCard();

    void uno();

    boolean canPlayCard(Card card);

    void finishedTurn();

    int getOpponentHandSize(int playerID);

    List<Player> getOpponentPlayers();

    List<Card> getMyPlayerHand();

    void pickColor(Color color);

    void setOpponentDrawCallback(Consumer<Integer> callback);
    void setOpponentPlayCallback(java.util.function.BiConsumer<Integer, Card> callback);
    void setWinCallback(Consumer<Player> callback);
    void setUnoShoutCallback(Consumer<String> callback);

}
