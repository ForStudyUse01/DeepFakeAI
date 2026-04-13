import os
import json
from typing import Dict, Any, List

import requests
import streamlit as st
import altair as alt
import streamlit.components.v1 as components


# ----------------------------
# Config
# ----------------------------
DEFAULT_API_BASE = os.getenv("API_BASE", "http://localhost:5000")


# ----------------------------
# Helpers
# ----------------------------
def get_api_base() -> str:
    return st.session_state.get("api_base") or DEFAULT_API_BASE


def set_api_base(url: str) -> None:
    st.session_state["api_base"] = url.rstrip("/")


def get_headers() -> Dict[str, str]:
    token = st.session_state.get("token", "")
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return headers


def api_get(path: str, params: Dict[str, Any] | None = None):
    url = f"{get_api_base()}{path}"
    res = requests.get(url, params=params, headers=get_headers(), timeout=20)
    res.raise_for_status()
    return res.json()


def api_post(path: str, payload: Dict[str, Any]):
    url = f"{get_api_base()}{path}"
    res = requests.post(url, data=json.dumps(payload), headers=get_headers(), timeout=20)
    res.raise_for_status()
    return res.json()


def ensure_session_defaults():
    st.session_state.setdefault("api_base", DEFAULT_API_BASE)
    st.session_state.setdefault("token", "")
    st.session_state.setdefault("role", "citizen")
    st.session_state.setdefault("name", "")


# ----------------------------
# UI Sections
# ----------------------------
def ui_login(default_role: str = "citizen"):
    st.subheader(f"Login — {default_role.title()}")
    with st.form(f"login_form_{default_role}", clear_on_submit=False):
        email = st.text_input("Email")
        password = st.text_input("Password", type="password")
        submitted = st.form_submit_button("Login")
    if submitted:
        try:
            out = api_post("/api/auth/login", {"email": email, "password": password})
            token = out.get("token")
            if token:
                st.session_state["token"] = token
                st.session_state["role"] = out.get("role", default_role)
                st.session_state["name"] = out.get("name", "")
                st.success("Authenticated.")
            else:
                st.error("Username or password incorrect.")
        except requests.HTTPError as e:
            status = e.response.status_code if e.response is not None else None
            text = e.response.text if e.response is not None else ""
            err_json = None
            try:
                if e.response is not None:
                    err_json = e.response.json()
            except Exception:
                err_json = None
            err_msg = (err_json or {}).get("error") if isinstance(err_json, dict) else None
            if status == 401 or (err_msg and "invalid credentials" in err_msg.lower()) or ("invalid credentials" in text.lower()):
                st.error("Username or password incorrect.")
            else:
                st.error("Something went wrong. Please try again.")


def ui_register(default_role: str = "citizen"):
    st.subheader(f"Register — {default_role.title()}")
    with st.form(f"register_form_{default_role}", clear_on_submit=False):
        email = st.text_input("Email")
        password = st.text_input("Password", type="password")
        role_choices = ["citizen", "police", "admin"]
        role_index = role_choices.index(default_role) if default_role in role_choices else 0
        role = st.selectbox("Role", role_choices, index=role_index)
        submitted = st.form_submit_button("Register")
    if submitted:
        try:
            out = api_post("/api/auth/register", {"email": email, "password": password, "name": email.split("@")[0], "role": role})
            token = out.get("token")
            if token:
                st.session_state["token"] = token
                st.session_state["role"] = out.get("role", role)
                st.session_state["name"] = out.get("name", "")
                st.success("Registered and logged in.")
            else:
                st.error("Could not create account. Please try again.")
        except requests.HTTPError as e:
            status = e.response.status_code if e.response is not None else None
            text = e.response.text if e.response is not None else ""
            err_json = None
            try:
                if e.response is not None:
                    err_json = e.response.json()
            except Exception:
                err_json = None
            err_msg = (err_json or {}).get("error") if isinstance(err_json, dict) else None
            if status == 409 or (err_msg and "already" in err_msg.lower()):
                st.error("Account already exists for this email.")
            else:
                st.error("Could not create account. Please try again.")


def ui_post_item():
    st.subheader("Post Lost / Found Item")
    if not st.session_state.get("token"):
        st.info("Please login to post.")
        return
    with st.form("post_item_form"):
        title = st.text_input("Title", placeholder="Black HP Laptop")
        status = st.selectbox("Status", ["lost", "found"])
        zone = st.text_input("Zone/Area", placeholder="Downtown")
        category = st.selectbox("Category", ["Electronics", "IDs", "Books", "Keys", "Others"])
        urgency = st.selectbox("Urgency", ["normal", "urgent", "critical"], index=0)
        image_url = st.text_input("Image URL (optional)")
        description = st.text_area("Description", placeholder="Add unique identifiers")
        submitted = st.form_submit_button("Create Item")
    if submitted:
        try:
            out = api_post("/api/items", {
                "title": title,
                "description": description,
                "category": category,
                "zone": zone,
                "status": status,
                "urgency": urgency,
                "image_url": image_url or None
            })
            item_id = out.get("id")
            if item_id:
                st.success("Item posted.")
                suggestions: List[Dict[str, Any]] = out.get("suggested_matches", [])
                if suggestions:
                    st.markdown("**Suggested matches:**")
                    for s in suggestions:
                        cols = st.columns([1, 3])
                        with cols[0]:
                            if s.get("image_url"):
                                st.image(s["image_url"], use_container_width=True)
                        with cols[1]:
                            st.write(f"{s.get('title')} — {s.get('zone')} — score {s.get('score')}")
            else:
                st.error("Could not create item. Please review fields and try again.")
        except requests.HTTPError as e:
            status = e.response.status_code if e.response is not None else None
            if status == 400:
                st.error("Please fill all required fields.")
            else:
                st.error("Could not create item. Please try again.")


def ui_browse():
    st.subheader("Browse Items")
    qtext = st.text_input("Search (case-insensitive)")
    col1, col2, col3, col4 = st.columns(4)
    status = col1.selectbox("Status", ["", "lost", "found"], index=0)
    category = col2.selectbox("Category", ["", "Electronics", "IDs", "Books", "Keys", "Others"], index=0)
    zone = col3.text_input("Zone/Area")
    urgency = col4.selectbox("Urgency", ["", "normal", "urgent", "critical"], index=0)
    params = {}
    if qtext: params["q"] = qtext
    if status: params["status"] = status
    if category: params["category"] = category
    if zone: params["zone"] = zone
    if urgency: params["urgency"] = urgency
    try:
        data: List[Dict[str, Any]] = api_get("/api/items", params)
    except requests.HTTPError:
        st.error("Could not load items. Please try again.")
        return
    for d in data:
        with st.container(border=True):
            cols = st.columns([2, 3])
            with cols[0]:
                if d.get("image_url"):
                    st.image(d["image_url"], use_container_width=True)
            with cols[1]:
                st.write(f"**{d['title']}**")
                st.caption(f"{d['zone']} • {d['category']} • {d['urgency']}")
                st.write((d.get("description") or "")[:200] + ("..." if len(d.get("description", "")) > 200 else ""))
                link = f"{get_api_base()}/public/item/{d['id']}"
                st.markdown(f"[View QR Page]({link})")
                cols2 = st.columns(2)
                if not d.get("claimed"):
                    with cols2[0]:
                        if st.button("Claim", key=f"claim-{d['id']}"):
                            if not st.session_state.get("token"):
                                st.warning("Please login first.")
                            else:
                                message = st.text_input("Proof/Description for verification", key=f"msg-{d['id']}")
                                if message:
                                    try:
                                        out = api_post("/api/claims", {"item_id": d["id"], "message": message})
                                        if out.get("id"):
                                            st.success("Claim submitted. Await verification.")
                                        else:
                                            st.error(out.get("error", "Failed to submit claim"))
                                    except requests.HTTPError as e:
                                        st.error(f"Failed: {e}")


def ui_alerts():
    st.subheader("Alerts (AI Suggestions)")
    if not st.session_state.get("token"):
        st.info("Please login to see alerts.")
        return
    try:
        suggestions: List[Dict[str, Any]] = api_get("/api/alerts")
    except requests.HTTPError:
        st.error("Could not load alerts. Please try again.")
        return
    if not suggestions:
        st.info("No alerts right now.")
        return
    for s in suggestions:
        with st.container(border=True):
            cols = st.columns([1, 3])
            with cols[0]:
                if s.get("image_url"):
                    st.image(s["image_url"], use_container_width=True)
            with cols[1]:
                st.write(f"Match score {s['score']} — {s['title']} ({s['status']})")
                st.caption(s.get("zone") or "")


def ui_claims():
    st.subheader("My Claims")
    if not st.session_state.get("token"):
        st.info("Please login to view claims.")
        return
    status_filter = st.selectbox("Status", ["", "pending", "approved", "rejected"], index=0)
    params = {"status": status_filter} if status_filter else {}
    try:
        data: List[Dict[str, Any]] = api_get("/api/claims", params)
    except requests.HTTPError:
        st.error("Could not load claims. Please try again.")
        return
    for c in data:
        with st.container(border=True):
            it = c.get("item") or {}
            st.write(f"Claim for: **{it.get('title','Unknown')}** — status: `{c['status']}`")
            st.caption(f"{it.get('zone','')} • {it.get('category','')} • {it.get('status','')}")
            if it.get("image_url"):
                st.image(it["image_url"], width=160)
            st.write(c.get("message") or "")


def ui_police_dashboard():
    st.subheader("Police Dashboard — Verify Claims")
    if st.session_state.get("role") not in ("police", "admin"):
        st.info("Police/Admin role required.")
        return
    try:
        pending: List[Dict[str, Any]] = api_get("/api/claims", {"status": "pending"})
    except requests.HTTPError:
        st.error("Could not load claims. Please try again.")
        return
    if not pending:
        st.info("No pending claims.")
        return
    for c in pending:
        with st.container(border=True):
            it = c.get("item") or {}
            st.write(f"Claim: **{it.get('title','Unknown')}** — claimant: `{c.get('claimant')}`")
            st.caption(f"{it.get('zone','')} • {it.get('category','')} • {it.get('status','')}")
            if it.get("image_url"):
                st.image(it["image_url"], width=160)
            st.write(c.get("message") or "")
            col_a, col_b = st.columns(2)
            with col_a:
                if st.button("Approve", key=f"approve-{c['id']}"):
                    try:
                        out = api_post("/api/claims/verify", {"claim_id": c["id"], "approve": True})
                        if out.get("ok"):
                            st.success("Approved")
                        else:
                            st.error("Could not approve. Please try again.")
                    except requests.HTTPError:
                        st.error("Could not approve. Please try again.")
            with col_b:
                if st.button("Reject", key=f"reject-{c['id']}"):
                    try:
                        out = api_post("/api/claims/verify", {"claim_id": c["id"], "approve": False})
                        if out.get("ok"):
                            st.warning("Rejected")
                        else:
                            st.error("Could not reject. Please try again.")
                    except requests.HTTPError:
                        st.error("Could not reject. Please try again.")


def ui_analytics():
    st.subheader("Analytics & Heatmap (by Zone/Category)")
    try:
        data = api_get("/api/analytics/summary")
    except requests.HTTPError:
        st.error("Could not load analytics. Please try again.")
        return
    by_zone: Dict[str, Dict[str, int]] = data.get("by_zone", {})
    by_category: Dict[str, Dict[str, int]] = data.get("by_category", {})

    # Zone Chart
    rows = []
    for zone, stats in by_zone.items():
        for status, count in stats.items():
            rows.append({"zone": zone, "status": status, "count": count})
    if rows:
        chart = alt.Chart(alt.Data(values=rows)).mark_bar().encode(
            x=alt.X("zone:N", sort='-y'),
            y=alt.Y("count:Q"),
            color="status:N",
            tooltip=["zone", "status", "count"],
        ).properties(height=320)
        st.altair_chart(chart, use_container_width=True)

    # Category Chart
    rows2 = []
    for cat, stats in by_category.items():
        for status, count in stats.items():
            rows2.append({"category": cat, "status": status, "count": count})
    if rows2:
        chart2 = alt.Chart(alt.Data(values=rows2)).mark_bar().encode(
            x=alt.X("category:N", sort='-y'),
            y=alt.Y("count:Q"),
            color="status:N",
            tooltip=["category", "status", "count"],
        ).properties(height=320)
        st.altair_chart(chart2, use_container_width=True)


def ui_settings():
    st.subheader("Settings")
    api_base = st.text_input("Backend API Base", value=get_api_base(), placeholder="http://localhost:5000")
    if st.button("Save API Base"):
        set_api_base(api_base)
        st.success("Saved. You may need to refresh data.")
    if st.session_state.get("token"):
        if st.button("Logout"):
            st.session_state["token"] = ""
            st.session_state["role"] = "citizen"
            st.session_state["name"] = ""
            st.success("Logged out.")


# ----------------------------
# App
# ----------------------------
st.set_page_config(page_title="SafeReturn", page_icon="🔎", layout="wide")
ensure_session_defaults()

st.title("🔎 SafeReturn — Smart City Lost & Found")
st.caption("AI-powered matches • Community + Police collaboration • City-wide insights")

with st.sidebar:
    # Auth sections at top
    with st.expander("Login", expanded=False):
        login_tabs = st.tabs(["Citizen", "Police", "Admin"])
        with login_tabs[0]:
            ui_login("citizen")
        with login_tabs[1]:
            ui_login("police")
        with login_tabs[2]:
            ui_login("admin")

    with st.expander("Register", expanded=False):
        reg_tabs = st.tabs(["Citizen", "Police", "Admin"])
        with reg_tabs[0]:
            ui_register("citizen")
        with reg_tabs[1]:
            ui_register("police")
        with reg_tabs[2]:
            ui_register("admin")

    with st.expander("AI Bot", expanded=False):
        components.iframe(
            src="https://app.spline.design/community/file/8cfb6748-f3dd-44dd-89fb-f46c7ab4186e",
            height=520,
        )

    nav = st.radio("Navigation", [
        "Browse",
        "Post Item",
        "Alerts",
        "My Claims",
        "Police Dashboard",
        "Analytics",
        "Settings",
    ], index=0)

if nav == "Browse":
    ui_browse()
elif nav == "Post Item":
    ui_post_item()
elif nav == "Alerts":
    ui_alerts()
elif nav == "My Claims":
    ui_claims()
elif nav == "Police Dashboard":
    ui_police_dashboard()
elif nav == "Analytics":
    ui_analytics()
elif nav == "Settings":
    ui_settings()
elif nav == "Settings":
    ui_settings()


