package com.group09;

import com.group09.Uno.Card;
import com.group09.Uno.Color;
import com.group09.Uno.Player;
import com.group09.Uno.Uno;
import com.group09.Uno.Value;
import junit.framework.TestCase;
import org.jspace.SequentialSpace;
import org.jspace.Space;
import org.jspace.FormalField;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class UnoTest extends TestCase {

    private SequentialSpace gameSpace;
    private SequentialSpace discardSpace;
    private Uno uno;

    @Override
    protected void setUp() throws Exception {
        gameSpace = new SequentialSpace();
        discardSpace = new SequentialSpace();
        uno = new Uno(gameSpace, discardSpace);
    }

    public void testGetPlayersReturnsPlayersFromGameSpace() {
        addPlayer(0, "Alice");
        addPlayer(2, "Bob");

        List<Player> players = uno.getPlayers();
        assertEquals(2, players.size());

        Map<Integer, String> playerLookup = new HashMap<>();
        for (Player player : players) {
            playerLookup.put(player.getPlayerID(), player.getPlayerName());
        }

        assertEquals("Alice", playerLookup.get(0));
        assertEquals("Bob", playerLookup.get(2));
    }

    public void testCanPlayCardReturnsTrueForMatchingColor() {
        setFaceUpCard(new Card(Color.RED, Value.FIVE));
        Card playable = new Card(Color.RED, Value.NINE);

        assertTrue(uno.canPlayCard(playable));
    }

    public void testCanPlayCardReturnsTrueForMatchingValue() {
        setFaceUpCard(new Card(Color.GREEN, Value.THREE));
        Card playable = new Card(Color.BLUE, Value.THREE);

        assertTrue(uno.canPlayCard(playable));
    }

    public void testCanPlayCardAllowsWildCards() {
        setFaceUpCard(new Card(Color.YELLOW, Value.SEVEN));
        Card chooseColor = new Card(Color.BLACK, Value.CHOOSE_COLOR);
        Card drawFour = new Card(Color.BLACK, Value.DRAW_FOUR);

        assertTrue(uno.canPlayCard(chooseColor));
        assertTrue(uno.canPlayCard(drawFour));
    }

    public void testCanPlayInSequenceWhenValuesMatch() {
        setFaceUpCard(new Card(Color.GREEN, Value.SIX));
        Card nextCard = new Card(Color.BLUE, Value.SIX);

        assertTrue(uno.canPlayInSequence(nextCard));
    }

    public void testCanPlayInSequenceReturnsFalseWhenValuesDiffer() {
        setFaceUpCard(new Card(Color.GREEN, Value.ONE));
        Card nextCard = new Card(Color.BLUE, Value.TWO);

        assertFalse(uno.canPlayInSequence(nextCard));
    }

    public void testGetFaceUpCardReturnsTopOfDiscardPile() {
        Card topCard = new Card(Color.BLUE, Value.EIGHT);
        setFaceUpCard(topCard);

        assertEquals(topCard, uno.getFaceUpCard());
    }

    public void testHasLegalCardReturnsTrueWhenMatchingCardExists() {
        setFaceUpCard(new Card(Color.RED, Value.FOUR));
        Space playerSpace = playerSpaceWithCards(
                new Card(Color.GREEN, Value.NINE),
                new Card(Color.RED, Value.ONE)
        );

        assertTrue(uno.hasLegalCard(playerSpace));
    }

    public void testHasLegalCardReturnsFalseWhenNoCardsMatch() {
        setFaceUpCard(new Card(Color.YELLOW, Value.FIVE));
        Space playerSpace = playerSpaceWithCards(
                new Card(Color.GREEN, Value.NINE),
                new Card(Color.RED, Value.ONE)
        );

        assertFalse(uno.hasLegalCard(playerSpace));
    }

    public void testComputeNextPlayerAdvancesWithoutSpecialCards() {
        addSequentialPlayers(4);
        List<Card> normalPlay = List.of(new Card(Color.GREEN, Value.TWO));

        int[] result = uno.computeNextPlayer(1, 1, normalPlay);

        assertEquals(2, result[0]);
        assertEquals(1, result[1]);
    }

    public void testComputeNextPlayerSkipsNextPlayerOnSkipCard() {
        addSequentialPlayers(4);
        List<Card> playedCards = List.of(new Card(Color.RED, Value.SKIP));

        int[] result = uno.computeNextPlayer(0, 1, playedCards);

        assertEquals(2, result[0]);
        assertEquals(1, result[1]);
    }

    public void testComputeNextPlayerReversesDirectionInMultiPlayerGame() {
        addSequentialPlayers(4);
        List<Card> playedCards = List.of(new Card(Color.BLUE, Value.REVERSE));

        int[] result = uno.computeNextPlayer(0, 1, playedCards);

        assertEquals(3, result[0]);
        assertEquals(-1, result[1]);
    }

    public void testComputeNextPlayerReverseActsAsSkipWithTwoPlayers() {
        addSequentialPlayers(2);
        List<Card> playedCards = List.of(new Card(Color.BLUE, Value.REVERSE));

        int[] result = uno.computeNextPlayer(0, 1, playedCards);

        assertEquals(0, result[0]);
        assertEquals(1, result[1]);
    }

    public void testComputeNextPlayerHandlesMultipleSkipCards() {
        addSequentialPlayers(4);
        List<Card> playedCards = List.of(
                new Card(Color.BLUE, Value.SKIP),
                new Card(Color.RED, Value.SKIP)
        );

        int[] result = uno.computeNextPlayer(0, 1, playedCards);

        assertEquals(3, result[0]);
        assertEquals(1, result[1]);
    }

    private void addPlayer(int id, String name) {
        try {
            gameSpace.put("playerName", id, name);
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }

    private void addSequentialPlayers(int totalPlayers) {
        for (int i = 0; i < totalPlayers; i++) {
            addPlayer(i, "Player " + i);
        }
    }

    private void setFaceUpCard(Card card) {
        try {
            clearDiscardSpace();
            discardSpace.put(card);
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }

    private Space playerSpaceWithCards(Card... cards) {
        SequentialSpace space = new SequentialSpace();
        try {
            for (Card card : cards) {
                space.put("cards", card);
            }
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
        return space;
    }

    private void clearDiscardSpace() throws InterruptedException {
        discardSpace.getAll(new FormalField(Object.class));
    }
}
