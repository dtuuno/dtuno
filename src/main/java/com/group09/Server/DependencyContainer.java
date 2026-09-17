package com.group09.Server;

import com.group09.Uno.Uno;
import org.jspace.Space;

import java.util.List;

public class DependencyContainer {

    public Space gameSpace;
    public Space deckSpace;
    public Space discardSpace;
    public List<Space> playerSpaces;
    public Uno uno;

    public DependencyContainer(Space gameSpace, Space deckSpace, Space discardSpace, List<Space>  playerSpaces, Uno uno) {
        this.gameSpace = gameSpace;
        this.deckSpace = deckSpace;
        this.discardSpace = discardSpace;
        this.playerSpaces = playerSpaces;
        this.uno = uno;
    }
}
