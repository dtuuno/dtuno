package com.group09.Uno;

import org.jspace.ActualField;
import org.jspace.FormalField;
import org.jspace.Space;

import java.sql.SQLOutput;
import java.util.ArrayList;
import java.util.List;

public class Uno {
    private Space discardSpace;
    private Space gameSpace;
    private Player winner;


    public Uno(Space gameSpace, Space discardSpace) {
        this.discardSpace = discardSpace;
        this.gameSpace = gameSpace;
    }

    public List<Player> getPlayers() {
        try {
            List<Object[]> players = gameSpace.queryAll(
                    new ActualField("playerName"),
                    new FormalField(Integer.class),
                    new FormalField(String.class)
            );

            List<Player> playerList = new ArrayList<>();
            for (Object[] player : players) {
                playerList.add(new Player((int) player[1], (String) player[2]));
            }
            return playerList;
        } catch (InterruptedException e) {
            throw new  RuntimeException(e);
        }
    }

    public boolean canPlayCard(Card playedCard) {
        Card top = getFaceUpCard();
        return (playedCard.value == Value.CHOOSE_COLOR || playedCard.value == Value.DRAW_FOUR)
                || playedCard.color == top.color
                || playedCard.value == top.value;
    }

    public boolean canPlayInSequence(Card playedCard) {
        return playedCard.value == getFaceUpCard().value;
    }

   public int[] computeNextPlayer(int currentPlayer, int direction, List<Card> playedCards) {
        List<Player> players = getPlayers();
        int totalSkips = 0;
        for (Card card : playedCards) {
            if (card.value.isSkipping(players.size())) {
                totalSkips++;
            } else if (card.value == Value.REVERSE) {
                direction *= -1;
            }
        }
        currentPlayer += direction * (totalSkips + 1);
        currentPlayer = (currentPlayer % players.size() + players.size()) % players.size();
        return new int[] { currentPlayer, direction };
    }

    public Card getFaceUpCard() {
        try {
            Object[] faceUpCard = discardSpace.query(new FormalField(Card.class));
            return (Card) faceUpCard[0];
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }

    public boolean hasLegalCard(Space playerSpace)
    {
        try {
            List<Object[]> result = playerSpace.queryAll(new ActualField("cards"), new FormalField(Card.class));
            for (Object[] row : result) {
                Card card = (Card) row[1];
                var canPlayCard = canPlayCard(card);
                if (canPlayCard) {
                    return true;
                }
            }
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }

        return false;
    }

    public boolean checkWin(Space playerSpace) {
        try {
            List<Object[]> result = playerSpace.queryAll(new ActualField("cards"), new FormalField(Card.class));
            return result == null || result.isEmpty();
        } catch (InterruptedException e){
            throw new RuntimeException(e);
        }
    }


    public boolean canPlayCardIfDrawCard(Card card) {
        var faceUpCard = getFaceUpCard();
        if (faceUpCard.value.getCardsToBeDrawn() == 0) {
            return true;
        }

        try {
            var cardsToBeDrawn = (int) gameSpace.query(new ActualField("cardsToBeDrawn"), new FormalField(Integer.class))[1];
            if (card.value.getCardsToBeDrawn() != 0 && cardsToBeDrawn != 0) {
                return card.value == faceUpCard.value;
            }

            return cardsToBeDrawn == 0;
        }
        catch (Exception e){
            throw new RuntimeException(e);
        }
    }

    public Player getWinner() {
        return winner;
    }

}