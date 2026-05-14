const express = require('express');
const axios = require('axios');
const oracledb = require('oracledb');
const app = express();
const port = 3000;

// JSON çıktılarını güzelleştir (Beautify)
app.set('json spaces', 2);



const dbConfig = {
  user: "ECOMds",
  password: "S_ECOMdsds",
  connectString: "narstb01.tm.turkcell.tgc:1521/NARSTB" 
};

app.use(express.json());

const ecomToken = '{"salesChannel":"SINGLE_HUB","subChannel":"WEB","msisdn":"5439680390","unregisteredCustomerId":null,"traceId":null,"channelId":null,"userName":"ecom_singlehub","password":"c7e7f8287d1b83efe18457db59d7548a8a4c14df3da99bf13722169d7eb529883c2edad7a5f827db6eeed22ac3f016d434d82325b78eca71654aeb345b02ed65","ldapCode":null,"ip":"127.0.0.1","port":"64666","segmentType":null,"userContractId":null,"userPaymentType":null,"sid":"0741B29CB2E0CF441C8ED358A90FD678","sellerUserName":null,"sourceId":null,"accountId":null,"turkcellIndividualPostPaid":false,"sourceIdOptional":{"present":false},"noneLogin":false}';

// Ana Sayfa
app.get('/', (req, res) => {
  res.send('REST Sunucusu Aktif!');
});

// --- SERVİS ROTALARI ---

// 1. Stok Servisi
app.get('api/stok-getir', async (req, res) => {
  const targetUrl = 'http://ws-service-integration-test-ecommerce.apps.tocpbmt1.tcs.turkcell.tgc/warehouse/depositor-stock-test-tls';
  try {
    const response = await axios.get(targetUrl, {
      headers: { 'accept': '*/*', 'ecom-token': ecomToken }
    });
    res.json(response.data);
  } catch (error) {
    res.status(500).json({ hata: 'Servis hatası', mesaj: error.message });
  }
});

// 2. Sipariş Servisi (Dış API)
app.get('api/orders/:orderId', async (req, res) => {
  const { orderId } = req.params;
  const targetUrl = `http://order-service-integration-test-ecommerce.apps.tocpbmt1.tcs.turkcell.tgc/order/${orderId}`;
  try {
    const response = await axios.get(targetUrl, {
      headers: { 'accept': '*/*', 'ecom-token': ecomToken }
    });
    res.json(response.data);
  } catch (error) {
    res.status(500).json({ hata: 'API hatası', mesaj: error.message });
  }
});

// 3. IMEI Güncelleme (POST)
app.post('api/imei-guncelle', async (req, res) => {
  const targetUrl = 'http://order-service-integration-test-ecommerce.apps.tocpbmt1.tcs.turkcell.tgc/order/update/imei';
  try {
    const response = await axios.post(targetUrl, req.body, {
      headers: { 'accept': '*/*', 'ecom-token': 'dsds', 'Content-Type': 'application/json' }
    });
    res.json(response.data);
  } catch (error) {
    res.status(500).json({ hata: 'Güncelleme hatası', mesaj: error.message });
  }
});

// 4. Veritabanından Sipariş Çekme (Oracle)
app.get('api/orders-db/:orderId', async (req, res) => {
  const orderId = req.params.orderId;
  let connection;

  try {
    connection = await oracledb.getConnection(dbConfig);

    // GÜVENLİ YÖNTEM: Bind Variable (:id) kullanımı
    const result = await connection.execute(
      `SELECT * FROM orders WHERE ID = :id`,
      { id: orderId }, // Parametre güvenli şekilde atanır
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ mesaj: "Kayıt bulunamadı" });
    }

    res.json({
      mesaj: "Veri çekildi",
      veriler: result.rows
    });

  } catch (err) {
    res.status(500).json({ hata: "DB hatası", mesaj: err.message });
  } finally {
    if (connection) {
      try { await connection.close(); } catch (e) { console.error(e); }
    }
  } 
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Sunucu ${PORT} portunda çalışıyor`);
});

app.get('/api/test-data', (req, res) => {
  res.json({
    user: { userId: 10542, userName: "ecom_singlehub" },
    order: orderJson
  });
});

let orderJson = {
  "orderId": 212,
  "orderNumber": "ORD-7742109",
  "orderDate": "2026-05-12T14:20:00",
  "status": "COMPLETED",
  "customer": {
    "id": 88421,
    "name": "Mehmet Demir",
    "contact": "505XXXXXXX"
  },
  "items": [
    {
      "productId": "IPH-15-PRO",
      "productName": "iPhone 15 Pro 256GB",
      "quantity": 1,
      "price": 75000.00,
      "currency": "TRY",
      "imei": "354678901234567"
    }
  ],
  "shippingAddress": {
    "city": "İstanbul",
    "district": "Maltepe",
    "details": "Turkcell Küçükyalı Plaza"
  },
  "paymentMethod": "CREDIT_CARD",
  "totalAmount": 75000.00
}
