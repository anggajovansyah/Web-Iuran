#include <iostream>
using namespace std;

//Definisi struktur Node
struct Node {
    string data;
    Node* next;
    Node* prev;
};

int main() {
    Node* head = new Node();
    head->data = "Kantor Pusat";
    head->next = nullptr; 
    head->prev = nullptr;

    Node* node2 = new Node();
    node2->data = "Kantor Cabang 1";
    node2->next = nullptr;
    head->prev = nullptr;
    
    Node* node3 = new Node();
    node3->data = "Kantor Cabang 2";
    node3->next = nullptr;
    head->prev = nullptr;

    //Menghubungkan node next dan prev
    head->next = node2; 
    node2->next = node3;

    node2->prev = head;
    node3->prev = node2;

    cout << "Node 1: " << node2->prev->data << endl;
    cout << "Node 2: " << node3->prev->data<< endl;
    cout << "Node 3: " << node2->next->data << endl;

    return 0;
}
