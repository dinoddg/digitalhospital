const express = require("express");
const { Medication, Order } = require("../models/Medication");
const { auth, isPatient } = require("../middleware/auth");
const nodemailer = require("nodemailer");
const cron = require("node-cron");

const router = express.Router();

// Email transporter
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Get all medications
router.get("/", auth, async (req, res) => {
  try {
    const { category, search, prescriptionRequired } = req.query;

    let query = {};

    if (category) {
      query.category = category;
    }

    if (prescriptionRequired !== undefined) {
      query.prescriptionRequired = prescriptionRequired === "true";
    }

    let medications = await Medication.find(query);

    // Filter by search term
    if (search) {
      medications = medications.filter(
        (med) =>
          med.name.toLowerCase().includes(search.toLowerCase()) ||
          (med.description &&
            med.description.toLowerCase().includes(search.toLowerCase()))
      );
    }

    res.json(medications);
  } catch (error) {
    console.error("Error fetching medications:", error);
    res.status(500).json({ message: "Error fetching medications" });
  }
});

// Seed sample medications (development only)
router.post("/seed", async (req, res) => {
  try {
    if (process.env.NODE_ENV === "production") {
      return res
        .status(403)
        .json({ message: "Seeding disabled in production" });
    }

    const samples = [
      {
        name: "Paracetamol",
        description: "Pain reliever and fever reducer",
        price: 35,
        category: "Painkiller",
        manufacturer: "Acme Pharma",
        stock: 500,
        prescriptionRequired: false,
        dosageForm: "Tablet",
        strength: "500mg",
        imageUrl: "",
      },
      {
        name: "Amoxicillin",
        description: "Antibiotic for bacterial infections",
        price: 120,
        category: "Antibiotic",
        manufacturer: "HealthCo Labs",
        stock: 200,
        prescriptionRequired: true,
        dosageForm: "Capsule",
        strength: "250mg",
        imageUrl: "",
      },
      {
        name: "Vitamin C",
        description: "Immune support supplement",
        price: 60,
        category: "Vitamin",
        manufacturer: "NutriWell",
        stock: 1000,
        prescriptionRequired: false,
        dosageForm: "Tablet",
        strength: "1000mg",
        imageUrl: "",
      },
      {
        name: "Metformin",
        description: "First-line medication for type 2 diabetes",
        price: 85,
        category: "Chronic Disease",
        manufacturer: "GlucoseCare",
        stock: 300,
        prescriptionRequired: true,
        dosageForm: "Tablet",
        strength: "500mg",
        imageUrl: "",
      },
      {
        name: "Ibuprofen",
        description: "NSAID for pain and inflammation",
        price: 50,
        category: "Painkiller",
        manufacturer: "ReliefCorp",
        stock: 600,
        prescriptionRequired: false,
        dosageForm: "Tablet",
        strength: "200mg",
        imageUrl: "",
      },
      {
        name: "Omeprazole",
        description: "Reduces stomach acid, for GERD",
        price: 95,
        category: "Supplement",
        manufacturer: "DigestWell",
        stock: 250,
        prescriptionRequired: false,
        dosageForm: "Capsule",
        strength: "20mg",
        imageUrl: "",
      },
      {
        name: "Dextromethorphan Syrup",
        description: "Cough suppressant syrup",
        price: 75,
        category: "Other",
        manufacturer: "CoughCare",
        stock: 150,
        prescriptionRequired: false,
        dosageForm: "Syrup",
        strength: "10mg/5ml",
        imageUrl: "",
      },
    ];

    const ops = samples.map((m) => ({
      updateOne: {
        filter: { name: m.name },
        update: { $set: m },
        upsert: true,
      },
    }));

    const result = await Medication.bulkWrite(ops);

    res.json({ message: "Medications seeded", result });
  } catch (error) {
    console.error("Seed error:", error);
    res.status(500).json({ message: "Error seeding medications" });
  }
});

// Get medication by ID
router.get("/:id", auth, async (req, res) => {
  try {
    const medication = await Medication.findById(req.params.id);

    if (!medication) {
      return res.status(404).json({ message: "Medication not found" });
    }

    res.json(medication);
  } catch (error) {
    res.status(500).json({ message: "Error fetching medication" });
  }
});

// Create order
router.post("/orders", auth, isPatient, async (req, res) => {
  try {
    const { items, deliveryAddress, paymentMethod } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ message: "No items in order" });
    }

    if (!deliveryAddress) {
      return res.status(400).json({ message: "Delivery address is required" });
    }

    // Calculate total and validate items
    let totalAmount = 0;
    const orderItems = [];

    for (const item of items) {
      const medication = await Medication.findById(item.medicationId);

      if (!medication) {
        return res
          .status(404)
          .json({ message: `Medication ${item.medicationId} not found` });
      }

      if (medication.stock < item.quantity) {
        return res.status(400).json({
          message: `Insufficient stock for ${medication.name}. Available: ${medication.stock}`,
        });
      }

      totalAmount += medication.price * item.quantity;

      orderItems.push({
        medicationId: medication._id,
        quantity: item.quantity,
        price: medication.price,
        reminderSettings: item.reminderSettings || {},
      });

      // Update stock
      medication.stock -= item.quantity;
      await medication.save();
    }

    // Create order
    const order = new Order({
      patientId: req.user._id,
      items: orderItems,
      totalAmount,
      deliveryAddress,
      paymentMethod: paymentMethod || "cod",
    });

    // Set estimated delivery (5 days from now)
    const estimatedDelivery = new Date();
    estimatedDelivery.setDate(estimatedDelivery.getDate() + 5);
    order.estimatedDelivery = estimatedDelivery;

    await order.save();

    // Populate medication details
    const populatedOrder = await Order.findById(order._id).populate(
      "items.medicationId",
      "name price dosageForm strength"
    );

    // Send confirmation email
    try {
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: req.user.email,
        subject: "Order Confirmation",
        html: `
          <h2>Order Placed Successfully</h2>
          <p>Dear ${req.user.name},</p>
          <p>Your medication order has been placed successfully.</p>
          <p><strong>Order ID:</strong> ${order._id}</p>
          <p><strong>Total Amount:</strong> ₹${totalAmount}</p>
          <p><strong>Estimated Delivery:</strong> ${estimatedDelivery.toDateString()}</p>
          <p>You will receive updates about your order status.</p>
        `,
      });
    } catch (emailError) {
      console.error("Email error:", emailError);
    }

    res.status(201).json({
      message: "Order placed successfully",
      order: populatedOrder,
    });
  } catch (error) {
    console.error("Error creating order:", error);
    res.status(500).json({ message: "Error creating order" });
  }
});

// Get patient's orders
router.get("/orders/my-orders", auth, isPatient, async (req, res) => {
  try {
    const { status } = req.query;

    let query = { patientId: req.user._id };
    if (status) {
      query.status = status;
    }

    const orders = await Order.find(query)
      .populate("items.medicationId", "name price dosageForm strength")
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    console.error("Error fetching orders:", error);
    res.status(500).json({ message: "Error fetching orders" });
  }
});

// Get single order
router.get("/orders/:id", auth, isPatient, async (req, res) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      patientId: req.user._id,
    }).populate(
      "items.medicationId",
      "name price dosageForm strength manufacturer"
    );

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: "Error fetching order" });
  }
});

// Cancel order
router.patch("/orders/:id/cancel", auth, isPatient, async (req, res) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      patientId: req.user._id,
    });

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (order.status === "delivered" || order.status === "shipped") {
      return res
        .status(400)
        .json({ message: "Cannot cancel order that is shipped or delivered" });
    }

    order.status = "cancelled";
    await order.save();

    // Restore stock
    for (const item of order.items) {
      const medication = await Medication.findById(item.medicationId);
      if (medication) {
        medication.stock += item.quantity;
        await medication.save();
      }
    }

    res.json({ message: "Order cancelled successfully", order });
  } catch (error) {
    console.error("Error cancelling order:", error);
    res.status(500).json({ message: "Error cancelling order" });
  }
});

// Medication reminder cron job - Runs every hour
cron.schedule("0 * * * *", async () => {
  try {
    const currentHour = new Date().getHours();
    const currentTime = `${currentHour.toString().padStart(2, "0")}:00`;

    // Find all delivered orders with reminder settings
    const orders = await Order.find({
      status: "delivered",
      "items.reminderSettings.enabled": true,
    })
      .populate("patientId", "email name")
      .populate("items.medicationId", "name dosageForm strength");

    for (const order of orders) {
      for (const item of order.items) {
        if (
          item.reminderSettings.enabled &&
          item.reminderSettings.times &&
          item.reminderSettings.times.includes(currentTime)
        ) {
          try {
            await transporter.sendMail({
              from: process.env.EMAIL_USER,
              to: order.patientId.email,
              subject: "Medication Reminder",
              html: `
                <h2>Time to Take Your Medication</h2>
                <p>Dear ${order.patientId.name},</p>
                <p>This is a reminder to take your medication:</p>
                <p><strong>Medicine:</strong> ${item.medicationId.name}</p>
                <p><strong>Form:</strong> ${item.medicationId.dosageForm}</p>
                <p><strong>Strength:</strong> ${item.medicationId.strength}</p>
                <p><strong>Time:</strong> ${currentTime}</p>
                <p>Please take your medication as prescribed.</p>
              `,
            });
          } catch (error) {
            console.error(`Failed to send medication reminder:`, error);
          }
        }
      }
    }
  } catch (error) {
    console.error("Medication reminder cron error:", error);
  }
});

// Get medication categories
router.get("/meta/categories", auth, async (req, res) => {
  try {
    const categories = await Medication.distinct("category");
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: "Error fetching categories" });
  }
});

module.exports = router;
