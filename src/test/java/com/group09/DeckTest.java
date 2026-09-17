package com.group09;

import com.group09.Uno.Card;
import com.group09.Uno.Color;
import com.group09.Uno.Deck;
import com.group09.Uno.Value;
import junit.framework.TestCase;
import org.jspace.ActualField;
import org.jspace.FormalField;
import org.jspace.SequentialSpace;
import org.jspace.Tuple;

import java.util.HashMap;
import java.util.LinkedList;
import java.util.List;

public class DeckTest extends TestCase
{
    SequentialSpace space;
    public DeckTest() {
        super("DeckTest");
        space = new SequentialSpace();
    }

    public void testCount() {
        try
        {
            Deck.addDeckToSpace(space);
        }
        catch (InterruptedException e)
        {
            throw new RuntimeException(e);
        }
        assertEquals(108, space.size());
    }

    public void testColors() {
        HashMap<Color, Integer> counterMap = new HashMap<>();
        for (Color color : Color.values()){
            counterMap.put(color, 0);
        }
        try
        {
            Deck.addDeckToSpace(space);


            List<Object[]> result = space.getAll(new FormalField(Card.class));
            for (Object[] resultObject : result) {
                Card card = (Card) resultObject[0];
                counterMap.put(card.color, counterMap.get(card.color) + 1);
            }
        }
        catch (InterruptedException e)
        {
            throw new RuntimeException(e);
        }

        assertEquals(25, counterMap.get(Color.RED).intValue());
        assertEquals(25, counterMap.get(Color.BLUE).intValue());
        assertEquals(25, counterMap.get(Color.GREEN).intValue());
        assertEquals(25, counterMap.get(Color.YELLOW).intValue());
        assertEquals(8, counterMap.get(Color.BLACK).intValue());
    }

    public void testValues() {
        HashMap<Value, Integer> counterMap = new HashMap<>();
        for (Value value : Value.values()){
            counterMap.put(value, 0);
        }
        try
        {
            Deck.addDeckToSpace(space);


            List<Object[]> result = space.getAll(new FormalField(Card.class));
            for (Object[] resultObject : result) {
                Card card = (Card) resultObject[0];
                counterMap.put(card.value, counterMap.get(card.value) + 1);
            }
        }
        catch (InterruptedException e)
        {
            throw new RuntimeException(e);
        }

        assertEquals(4, counterMap.get(Value.ZERO).intValue());
        assertEquals(8, counterMap.get(Value.ONE).intValue());
        assertEquals(8, counterMap.get(Value.TWO).intValue());
        assertEquals(8, counterMap.get(Value.THREE).intValue());
        assertEquals(8, counterMap.get(Value.FOUR).intValue());
        assertEquals(8, counterMap.get(Value.FIVE).intValue());
        assertEquals(8, counterMap.get(Value.SIX).intValue());
        assertEquals(8, counterMap.get(Value.SEVEN).intValue());
        assertEquals(8, counterMap.get(Value.EIGHT).intValue());
        assertEquals(8, counterMap.get(Value.NINE).intValue());
        assertEquals(8, counterMap.get(Value.SKIP).intValue());
        assertEquals(8, counterMap.get(Value.DRAW_TWO).intValue());
        assertEquals(8, counterMap.get(Value.REVERSE).intValue());

        assertEquals(4, counterMap.get(Value.CHOOSE_COLOR).intValue());
        assertEquals(4, counterMap.get(Value.DRAW_FOUR).intValue());

    }
}
