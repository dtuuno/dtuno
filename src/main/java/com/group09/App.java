package com.group09;

import com.group09.Client.Client;
import com.group09.Server.Server;
import javafx.application.Application;
import org.jspace.FormalField;
import org.jspace.SequentialSpace;
import org.jspace.Space;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;

public class App {

    public static void main(String[] argv) {
        if (argv.length > 0 && argv[0].equals("server")) {
            Server server = new Server();
            BufferedReader reader = new BufferedReader(new InputStreamReader(System.in));
            try
            {
                reader.readLine();
            }
            catch (IOException e)
            {
                throw new RuntimeException(e);
            }
            server.stop();
        }
        else {
            Application.launch(Client.class, argv);
        }
    }

}
