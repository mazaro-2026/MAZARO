let cart = JSON.parse(localStorage.getItem("mazaroCart")) || [];


function addToCart(productId, productName, sizeId, price) {
    const size = document.getElementById(sizeId).value;

    if (size === "") {
        alert("من فضلك اختر المقاس أولاً");
        return;
    }

    const existingItem = cart.find(item =>
        item.productId === productId && item.size === size
    );

    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({
            productId: productId,
            name: productName,
            size: size,
            price: price,
            quantity: 1
        });
    }

    saveCart();
    displayCart();

    document.getElementById("cart").classList.add("active");
    document.getElementById("cart-overlay").classList.add("active");

    alert("تمت إضافة المنتج إلى السلة بنجاح");
}
function saveCart() {
    localStorage.setItem("mazaroCart", JSON.stringify(cart));
}


function toggleCart() {
    document.getElementById("cart").classList.toggle("active");

    document.getElementById("cart-overlay").classList.toggle("active");
}



function displayCart() {
    const cartItems = document.getElementById("cart-items");
    const cartTotal = document.getElementById("cart-total");
    const cartCount = document.getElementById("cart-count");

    cartItems.innerHTML = "";

    let total = 0;
    let count = 0;

    if (cart.length === 0) {
        cartItems.innerHTML = `
            <tr>
                <td colspan="6">حقيبتك فارغة حالياً</td>
            </tr>
        `;
    }

    cart.forEach((item, index) => {
        const itemTotal = item.price * item.quantity;

        total += itemTotal;
        count += item.quantity;

        cartItems.innerHTML += `
            <tr>
                <td>${item.name}</td>
                <td>${item.size}</td>
                <td>${item.price} EGP</td>
                <td>
                    <button onclick="changeQuantity(${index}, -1)">−</button>
                    ${item.quantity}
                    <button onclick="changeQuantity(${index}, 1)">+</button>
                </td>
                <td>${itemTotal} EGP</td>
                <td>
                    <button onclick="removeItem(${index})">حذف</button>
                </td>
            </tr>
        `;
    });

    cartTotal.textContent = total;
    cartCount.textContent = count;
}

function changeQuantity(index, amount) {
    cart[index].quantity += amount;

    if (cart[index].quantity <= 0) {
        cart.splice(index, 1);
    }

    saveCart();
    displayCart();
}

function removeItem(index) {
    cart.splice(index, 1);

    saveCart();
    displayCart();
}


function clearCart() {
    if (cart.length === 0) {
        alert("السلة فارغة بالفعل");
        return;
    }

    const confirmed = confirm("هل أنت متأكد من حذف جميع المنتجات من السلة؟");

    if (!confirmed) {
        return;
    }

    cart = [];

    saveCart();
    displayCart();

    alert("تم تفريغ السلة بنجاح");
}
function generateOrderId() {
    let counter = Number(localStorage.getItem("mazaroOrderCounter")) || 0;

    counter++;

    localStorage.setItem("mazaroOrderCounter", counter);

    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    const number = String(counter).padStart(3, "0");

    return "MAZ-" + year + month + day + "-" + number;
}

let isCheckingOut = false;

async function checkout() {
const oldWhatsAppLink = document.getElementById("whatsapp-order-link");

if (oldWhatsAppLink) {
    oldWhatsAppLink.style.display = "none";
}
    if (isCheckingOut) {
        alert("جاري تسجيل طلبك، من فضلك انتظر.");
        return;
    }

    if (cart.length === 0) {
        alert("السلة فارغة");
        return;
    }

    const name = document.getElementById("customer-name").value.trim();
    const phoneNumber = document.getElementById("customer-phone").value.trim();
    const address = document.getElementById("customer-address").value.trim();
    const paymentMethod = document.getElementById("payment-method").value;
    const notes = document.getElementById("customer-notes").value.trim();

    if (!name || !phoneNumber || !address || !paymentMethod) {
        alert("من فضلك أكمل بيانات العميل واختر طريقة الدفع");
        return;
    }

    if (!/^[0-9+\s-]{10,20}$/.test(phoneNumber)) {
        alert("من فضلك أدخل رقم هاتف صحيح");
        return;
    }

    if (!window.mazaroDB) {
        alert("تعذر الاتصال بقاعدة البيانات. حاول مرة أخرى.");
        return;
    }


const invalidItem = cart.find(item =>
    !item.productId ||
    !item.size ||
    !Number.isInteger(item.quantity) ||
    item.quantity < 1
);

if (invalidItem) {
    alert("يوجد منتج ببيانات غير مكتملة في السلة. احذفه وأضفه مرة أخرى.");
    return;
}

const orderItems = cart.map(item => ({
    product_id: item.productId,
    size: item.size,
    quantity: item.quantity
}));

const checkoutButton = document.querySelector(
    'button[onclick="checkout()"]'
);

if (!checkoutButton) {
    alert("تعذر العثور على زر إتمام الطلب.");
    return;
}

isCheckingOut = true;
checkoutButton.disabled = true;
checkoutButton.textContent = "جاري تسجيل الطلب...";


try {

        
const { data: orderResult, error } = await window.mazaroDB
    .rpc("create_mazaro_order", {
        p_customer_name: name,
        p_customer_phone: phoneNumber,
        p_customer_address: address,
        p_payment_method: paymentMethod,
        p_order_items: orderItems,
        p_notes: notes || null
    });
if (error) {
    if (whatsappWindow) {
    whatsappWindow.close();
}
    console.error("Supabase Error:", error);

    alert(
        "خطأ تسجيل الطلب:\n" +
        error.message +
        "\n\nالتفاصيل:\n" +
        (error.details || "لا توجد تفاصيل") +
        "\n\nالسبب:\n" +
        (error.hint || "لا يوجد")
    );

    return;
}

if (
    !orderResult ||
    !orderResult.order_number ||
    !Array.isArray(orderResult.order_details) ||
    orderResult.order_details.length === 0 ||
    !Number.isFinite(Number(orderResult.total_amount))
) {
    if (whatsappWindow) {
        whatsappWindow.close();
    }

    alert("لم يتم استلام تأكيد صحيح للطلب من قاعدة البيانات.");

    return;
}

        const orderId = orderResult.order_number;
const orderDetails = orderResult.order_details;
const total = orderResult.total_amount;

let message =
    "MAZARO - NEW ORDER\n\n" +
    "رقم الطلب: " + orderId + "\n\n" +
    "بيانات العميل:\n" +
    "الاسم: " + name + "\n" +
    "الهاتف: " + phoneNumber + "\n" +
    "العنوان: " + address + "\n" +
    "طريقة الدفع: " + paymentMethod + "\n\n" +
    "تفاصيل الطلب:\n";

orderDetails.forEach(item => {
    message +=
        "\nالمنتج: " + item.name +
        "\nالمقاس: " + item.size +
        "\nالكمية: " + item.quantity +
        "\nالسعر: " + item.price + " EGP" +
        "\nالإجمالي: " + item.subtotal + " EGP\n";
});

message += "\nإجمالي الطلب: " + total + " EGP";

if (notes) {
    message += "\nملاحظات العميل: " + notes;
}
            
const whatsappPhone = "201016456011";
const whatsappURL =
    "https://wa.me/" +
    whatsappPhone +
    "?text=" +
    encodeURIComponent(message);
window.open(whatsappURL, "_blank");

cart = [];
saveCart();
displayCart();
alert(
    "تم تسجيل طلبك بنجاح! رقم الطلب: " + orderId +""
);

    } catch (error) {
      if (whatsappWindow) {
    whatsappWindow.close();
}
        console.error(error);
        alert("حدث خطأ أثناء تسجيل الطلب. حاول مرة أخرى.");
    } finally {
    checkoutButton.disabled = false;
    checkoutButton.textContent = "إتمام الطلب عبر WhatsApp";

    isCheckingOut = false;
}
}

function saveCustomerDetails() {
    const customer = {
        name: document.getElementById("customer-name")?.value || "",
        phone: document.getElementById("customer-phone")?.value || "",
        address: document.getElementById("customer-address")?.value || "",
        notes: document.getElementById("customer-notes")?.value || "",
        payment: document.getElementById("payment-method")?.value || ""
    };

    localStorage.setItem("mazaroCustomer", JSON.stringify(customer));
}

// استرجاع بيانات العميل

function loadCustomerDetails() {
    const customer = JSON.parse(
        localStorage.getItem("mazaroCustomer")
    ) || {};

    if (document.getElementById("customer-name"))
        document.getElementById("customer-name").value = customer.name || "";

    if (document.getElementById("customer-phone"))
        document.getElementById("customer-phone").value = customer.phone || "";

    if (document.getElementById("customer-address"))
        document.getElementById("customer-address").value = customer.address || "";

    if (document.getElementById("customer-notes"))
        document.getElementById("customer-notes").value = customer.notes || "";

    if (document.getElementById("payment-method"))
        document.getElementById("payment-method").value = customer.payment || "";
}


// حفظ البيانات مع كل كتابة
document.addEventListener("input", function(event) {
    const fields = [
        "customer-name",
        "customer-phone",
        "customer-address",
        "customer-notes"
    ];

    if (fields.includes(event.target.id)) {
        saveCustomerDetails();
    }
});

// حفظ طريقة الدفع عند تغييرها
document.getElementById("payment-method")
    ?.addEventListener("change", saveCustomerDetails);

// استرجاع البيانات عند فتح الصفحة
loadCustomerDetails();
displayCart();