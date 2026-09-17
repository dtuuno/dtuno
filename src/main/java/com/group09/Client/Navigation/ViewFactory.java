package com.group09.Client.Navigation;

import com.group09.Client.GameController.GameController;
import com.group09.Client.GameView;
import com.group09.Client.LobbyView;
import com.group09.Client.MenuController;
import com.group09.Client.StartscreenView;
import javafx.scene.Parent;

public class ViewFactory {
    private final NavigationController nav;
    private MenuController menuController;

    public ViewFactory(NavigationController nav) {
        this.nav = nav;
    }

    public Parent createStartscreenView() {
        menuController = new MenuController(nav);
        return new StartscreenView(nav, menuController).getRoot();
    }

    public Parent createGameView(GameController gameController, double width, double height) {
        return new GameView(nav, gameController, width, height).getRoot();
    }

    public Parent createLobbyView(MenuController menuController, boolean isCreator) {
        return new LobbyView(nav, menuController, isCreator).getRoot();
    }
}
