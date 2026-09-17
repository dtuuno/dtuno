package com.group09.Client;

import com.group09.Client.Navigation.NavigationController;
import com.group09.Uno.Player;
import javafx.animation.FadeTransition;
import javafx.geometry.Pos;
import javafx.scene.Scene;
import javafx.scene.control.Button;
import javafx.scene.effect.DropShadow;
import javafx.scene.layout.VBox;
import javafx.scene.paint.Color;
import javafx.scene.text.Font;
import javafx.scene.text.Text;
import javafx.stage.Modality;
import javafx.stage.Stage;
import javafx.util.Duration;

public class WinPopup {

    private final Stage popup;

    public WinPopup(NavigationController nav, Player player) {
        popup = new Stage();
        popup.setTitle("UNO - Winner!");
        popup.initModality(Modality.APPLICATION_MODAL);
        popup.initOwner(nav.getStage());

        // Winner text
        Text winnerText = new Text("🎉 Winner: " + player.getPlayerName() + " 🎉");
        winnerText.setFont(Font.font("Arial", 36));
        winnerText.setFill(Color.YELLOW);
        winnerText.setStroke(Color.ORANGE);
        winnerText.setStrokeWidth(2);
        winnerText.setEffect(new DropShadow(10, Color.BLACK));

        // Close button
        Button closeBtn = new Button("Return to home");
        closeBtn.setFont(Font.font("Arial", 18));
        closeBtn.setStyle(
                "-fx-background-color: linear-gradient(#ff6a00, #ee0979);" +
                        "-fx-text-fill: white;" +
                        "-fx-background-radius: 15;" +
                        "-fx-padding: 10 20 10 20;"
        );

        // Hover effect
        closeBtn.setOnMouseEntered(e -> closeBtn.setStyle(
                "-fx-background-color: linear-gradient(#ee0979, #ff6a00);" +
                        "-fx-text-fill: white;" +
                        "-fx-background-radius: 15;" +
                        "-fx-padding: 10 20 10 20;"
        ));
        closeBtn.setOnMouseExited(e -> closeBtn.setStyle(
                "-fx-background-color: linear-gradient(#ff6a00, #ee0979);" +
                        "-fx-text-fill: white;" +
                        "-fx-background-radius: 15;" +
                        "-fx-padding: 10 20 10 20;"
        ));

        // When button is clicked: close popup and return home
        closeBtn.setOnAction(e -> {
            popup.close();       // close the popup
            nav.showStartscreen(); // navigate home
        });

        // Layout
        VBox layout = new VBox(30);
        layout.setAlignment(Pos.CENTER);
        layout.getChildren().addAll(winnerText, closeBtn);
        layout.setStyle(
                "-fx-background-color: linear-gradient(to bottom, #2c3e50, #4ca1af);" +
                        "-fx-padding: 40px;" +
                        "-fx-border-radius: 20;" +
                        "-fx-background-radius: 20;" +
                        "-fx-effect: dropshadow(gaussian, rgba(0,0,0,0.7), 10, 0.5, 0, 0);"
        );

        // Scene
        Scene scene = new Scene(layout);
        popup.setScene(scene);

        // Optional: fade-in animation
        FadeTransition fadeIn = new FadeTransition(Duration.millis(400), layout);
        fadeIn.setFromValue(0);
        fadeIn.setToValue(1);
        fadeIn.play();
    }

    public void show() {
        popup.showAndWait();
    }
}
