package com.group09.Uno;

import java.util.ArrayList;
import java.util.List;

public class Player {
    private final int playerID;
    private String playerName;
    private List<Card> hand;

    public Player(int playerID, String playerName) {
        this.playerID = playerID;
        this.playerName = playerName;
        this.hand = new ArrayList<>();
    }

    public int getPlayerID() {
        return playerID;
    }

    public String getPlayerName() {
        return playerName;
    }

    public List<Card> getHand() {
        return hand;
    }

    public void setHand(List<Card> hand) {
        this.hand = hand;
    }

    //To be implemented to show playable cards
    /*
    public List<Card> playableCards(Card topCard) {
        playables = List<Card>;
        for (Card c : hand) {
            if (blabla.canPlayCard(topcard, c)){
                playables.add(c);
        }
    return playables;
    }
     */
}
