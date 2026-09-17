package com.group09.Uno;

import org.jspace.Tuple;

public class Card {
    public Color color;
    public final Value value;

    public Card(Color color, Value value) {
        this.color = color;
        this.value = value;
    }

    @Override
    public boolean equals(Object obj)
    {
        if (!obj.getClass().equals(Card.class)){
            return false;
        }
        Card card = (Card) obj;
        return this.value == card.value && this.color == card.color;
    }

    public void resetCardForDeck() {
        if (this.value == Value.CHOOSE_COLOR || this.value == Value.DRAW_FOUR) {
            this.color = Color.BLACK;
        }
    }
}
