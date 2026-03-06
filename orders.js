const express = require("express");
const app = express();
const bodyParser = require("body-parser");
const mongoose = require("mongoose");
const axios = require("axios"); // The tool to talk to your other APIs!

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// 1. Connect to MongoDB Atlas (Use your working URI!)
const uri = "mongodb+srv://soulaymanelkharraz2006_db_user:wzVeEfPzccpsRxUu@cluster1.ykghf7g.mongodb.net/library";

mongoose.connect(uri)
    .then(() => console.log("Connected to MongoDB !!!"))
    .catch(err => console.log("Database connection error: ", err));

// 2. Load the Model
require("./Order");
const Order = mongoose.model("Order");

// --- ROUTES ---

// Route 1: Home
app.get("/", (req, res) => {
    res.send("Welcome to orders service !!!");
});

// Route 2: Add an order
app.post("/order", (req, res) => {
    const newOrder = {
        CustomerID: new mongoose.Types.ObjectId(req.body.CustomerID),
        BookID: new mongoose.Types.ObjectId(req.body.BookID),
        initialDate: req.body.initialDate,
        deliveryDate: req.body.deliveryDate
    };
    
    const order = new Order(newOrder);
    order.save()
        .then(() => res.json({ message: "A new order added !!!" }))
        .catch(err => res.status(500).json(err));
});

// Route 3: List all orders
app.get("/orders", (req, res) => {
    Order.find()
        .then(orders => res.json({ orders: orders }))
        .catch(err => res.status(500).json(err));
});

// Route 4: Get Order by ID (THE MICROSERVICE AGGREGATION)
app.get("/order/:id", (req, res) => {
    Order.findById(req.params.id)
        .then(order => {
            if (order) {
                // We have the order, now let's ask the other services for the details!
                axios.get(`service-customers.vercel.app/customers/${order.CustomerID}`)
                    .then(response => {
                        const orderObject = {
                            customerName: response.data.customer.name,
                            bookTitle: "" // We will fill this next
                        };
                        
                        axios.get(`service-books.vercel.app/books/${order.BookID}`)
                            .then(response => {
                                orderObject.bookTitle = response.data.book.title;
                                orderObject.initialDate = order.initialDate;
                                orderObject.deliveryDate = order.deliveryDate;
                                
                                // Send the final combined response!
                                res.json({ order: orderObject });
                            })
                            .catch(err => res.status(500).send("Books service is down or book not found"));
                    })
                    .catch(err => res.status(500).send("Customers service is down or customer not found"));
            } else {
                res.status(404).json({ message: "Order not found" });
            }
        })
        .catch(err => res.status(500).json(err));
});

// 3. Start the server on port 6666
app.listen(6666, () => {
    console.log("Up and running! This is our orders service"); 
});
module.exports = app;