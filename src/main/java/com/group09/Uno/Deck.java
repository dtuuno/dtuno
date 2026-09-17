package com.group09.Uno;

import org.jspace.Space;

import java.util.ArrayList;

public class Deck {

    public static void addDeckToSpace(Space space) throws InterruptedException {
        ArrayList<Card> cards = getBlackCards();
        for (Color color : Color.values()) {
            if (color == Color.BLACK) {
                continue;
            }
            cards.addAll(getCardsInColor(color));
        }
        for (Card card : cards) {
            space.put(card);
        }
    }

    public static ArrayList<Card> getCardsInColor(Color color) {
        if (color == Color.BLACK) {
            return getBlackCards();
        }
        ArrayList<Card> cards = new ArrayList<>();
        for (Value cardValue : Value.values()) {
            if (cardValue == Value.CHOOSE_COLOR) {
                continue;
            }
            if (cardValue == Value.DRAW_FOUR) {
                continue;
            }

            cards.add(new Card(color, cardValue));

            if (cardValue != Value.ZERO){
                cards.add(new Card(color, cardValue));
            }
        }
        return cards;
    }

    private static ArrayList<Card> getBlackCards() {
        ArrayList<Card> blackCards = new ArrayList<>();
        for (int i = 0; i < 4; i++) {
            Card chooseColor = new Card(Color.BLACK, Value.CHOOSE_COLOR);
            Card drawFour = new Card(Color.BLACK, Value.DRAW_FOUR);

            blackCards.add(chooseColor);
            blackCards.add(drawFour);
        }
        return blackCards;
    }
}
