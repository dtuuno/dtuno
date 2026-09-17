package com.group09.Client.Navigation;

import com.group09.Client.Components.ChooseColorPopup;
import com.group09.Client.WinPopup;
import com.group09.Client.LobbyNamePopup;
import com.group09.Client.GameController.GameController;
import com.group09.Client.JoinGamePopup;
import com.group09.Client.MenuController;
import com.group09.Client.UIConstants;
import com.group09.Uno.Player;
import javafx.application.Platform;
import javafx.scene.Parent;
import javafx.scene.Scene;
import javafx.stage.Stage;

public class NavigationController {

    private final Stage stage;
    private final ViewFactory viewFactory;

    private double width = UIConstants.APPLICATION_WIDTH;
    private double height = UIConstants.APPLICATION_HEIGHT;

    private Parent startScreenView;
    private Parent lobbyView;
    private Parent gameView;

    public NavigationController(Stage stage) {
        this.stage = stage;
        this.viewFactory = new ViewFactory(this);
    }

    public void showStartscreen() {
        runOnFxThread(() -> {
            startScreenView = viewFactory.createStartscreenView();
            setRoot(startScreenView);
        });
    }

    public void showLobby(MenuController menuController, boolean isCreator) {
        runOnFxThread(() -> {
            lobbyView = viewFactory.createLobbyView(menuController, isCreator);
            setRoot(lobbyView);
        });
    }

    public void showGame(GameController gameController) {
        runOnFxThread(() -> {
            gameView = viewFactory.createGameView(gameController, width, height);
            setRoot(gameView);
        });
    }

    public void showColorPicker(GameController controller) {
        runOnFxThread(() -> {
            ChooseColorPopup popup = new ChooseColorPopup(stage, controller);
            popup.centerOnScreen();
            popup.showAndWait();
        });
    }

    public void showLobbyNamePopup(MenuController menuController) {
        runOnFxThread(() -> {
            LobbyNamePopup popup = new LobbyNamePopup(stage, menuController);
            popup.showAndWait();
        });
    }

    public void showJoinGamePopup(MenuController menuController) {
        runOnFxThread(() -> {
            JoinGamePopup popup = new JoinGamePopup(this, menuController);
            popup.show();
        });
    }

    public void showWinnerPopup(Player player) {
        runOnFxThread(() -> {
            WinPopup popup = new WinPopup(this, player);
            popup.show();
        });
    }

    private void setRoot(Parent root) {
        if (stage.getScene() == null) {
            stage.setScene(new Scene(root, width, height));
        } else {
            stage.getScene().setRoot(root);
        }
    }

    public Stage getStage() {
        return stage;
    }

    private void runOnFxThread(Runnable action) {
        if (Platform.isFxApplicationThread()) {
            action.run();
        } else {
            Platform.runLater(action);
        }
    }
}