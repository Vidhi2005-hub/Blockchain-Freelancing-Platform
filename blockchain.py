import datetime
import hashlib
import json
import sys
from flask import Flask, jsonify, request
from flask_cors import CORS
import requests
from uuid import uuid4
from urllib.parse import urlparse


class Blockchain:
    def __init__(self):
        self.chain = []
        self.transactions = []
        self.create_block(proof=1, previous_hash='0')
        self.nodes = set()

    def create_block(self, proof, previous_hash):
        block = {
            'index': len(self.chain) + 1,
            'timestamp': str(datetime.datetime.now()),
            'transactions': self.transactions,
            'proof': proof,
            'previous_hash': previous_hash
        }
        self.transactions = []
        self.chain.append(block)
        return block

    def get_previous_block(self):
        return self.chain[-1]

    def proof_of_work(self, previous_proof):
        new_proof = 1
        check_proof = False
        while check_proof is False:
            hash_operation = hashlib.sha256(
                str(new_proof**2 - previous_proof**2).encode()).hexdigest()
            if hash_operation[:4] == '0000':
                check_proof = True
            else:
                new_proof += 1
        return new_proof

    def hash(self, block):
        encoded_block = json.dumps(block, sort_keys=True).encode()
        return hashlib.sha256(encoded_block).hexdigest()

    def is_chain_valid(self, chain):
        previous_block = chain[0]
        block_index = 1
        while block_index < len(chain):
            block = chain[block_index]
            if block['previous_hash'] != self.hash(previous_block):
                return False
            previous_proof = previous_block['proof']
            proof = block['proof']
            hash_operation = hashlib.sha256(
                str(proof**2 - previous_proof**2).encode()).hexdigest()
            if hash_operation[:4] != '0000':
                return False
            previous_block = block
            block_index += 1
        return True

    def add_transaction(self, client, freelancer, job_title, description, amount, status="created", rating=None):
        self.transactions.append({
            'client': client,
            'freelancer': freelancer,
            'job_title': job_title,
            'description': description,
            'amount': amount,
            'status': status,
            'rating': rating
        })
        previous_block = self.get_previous_block()
        return previous_block['index'] + 1

    def add_node(self, address):
        parsed_url = urlparse(address.strip())
        netloc = parsed_url.netloc or parsed_url.path
        if netloc:
            self.nodes.add(netloc)

    def replace_chain(self):
        network = self.nodes
        longest_chain = None
        max_length = len(self.chain)
        for node in network:
            try:
                response = requests.get(f'http://{node}/get_chain', timeout=5)
                if response.status_code == 200:
                    length = response.json()['length']
                    chain = response.json()['chain']
                    if length > max_length and self.is_chain_valid(chain):
                        max_length = length
                        longest_chain = chain
            except requests.exceptions.RequestException:
                continue
        if longest_chain:
            self.chain = longest_chain
            return True
        return False


# Creating the web app
app = Flask(__name__, static_folder='frontend', static_url_path='')
app.config['SEND_FILE_MAX_AGE_DEFAULT'] = 0
CORS(app)


@app.after_request
def add_no_cache_headers(response):
    response.headers['Cache-Control'] = 'no-store'
    return response


node_address = str(uuid4()).replace('-', '')

blockchain = Blockchain()


@app.route('/', methods=['GET'])
def serve_frontend():
    return app.send_static_file('index.html')


# Mine a new block
@app.route('/mine_block', methods=['GET'])
def mine_block():
    previous_block = blockchain.get_previous_block()
    previous_proof = previous_block['proof']
    proof = blockchain.proof_of_work(previous_proof)
    previous_hash = blockchain.hash(previous_block)
    blockchain.add_transaction(client=node_address, freelancer="System",
                               job_title="Mining Reward", description="Reward for mining", amount=1)
    block = blockchain.create_block(proof, previous_hash)
    response = {'message': 'Block mined successfully!',
                'index': block['index'],
                'transactions': block['transactions'],
                'proof': block['proof'],
                'previous_hash': block['previous_hash']}
    return jsonify(response), 200


# Get full blockchain
@app.route('/get_chain', methods=['GET'])
def get_chain():
    response = {'chain': blockchain.chain, 'length': len(blockchain.chain)}
    return jsonify(response), 200


# Check if chain valid
@app.route('/is_valid', methods=['GET'])
def is_valid():
    is_valid = blockchain.is_chain_valid(blockchain.chain)
    if is_valid:
        response = {'message': 'Blockchain is valid.'}
    else:
        response = {'message': 'Blockchain is NOT valid.'}
    return jsonify(response), 200


# Create new freelance contract (Transaction)
@app.route('/create_contract', methods=['POST'])
def create_contract():
    json_data = request.get_json(silent=True)
    required_fields = ['client', 'freelancer', 'job_title',
                       'description', 'amount']
    if not json_data or not all(
        field in json_data and str(json_data[field]).strip() != ''
        for field in required_fields
    ):
        return jsonify({'message': 'Missing contract fields'}), 400
    index = blockchain.add_transaction(
        json_data['client'], json_data['freelancer'], json_data['job_title'],
        json_data['description'], json_data['amount']
    )
    response = {'message': f'This contract will be added to Block {index}'}
    return jsonify(response), 201


# Update job status or rating
@app.route('/update_contract', methods=['POST'])
def update_contract():
    json_data = request.get_json(silent=True)
    required_fields = ['client', 'freelancer', 'status']
    if not json_data or not all(
        field in json_data and str(json_data[field]).strip() != ''
        for field in required_fields
    ):
        return jsonify({'message': 'Missing fields'}), 400
    blockchain.add_transaction(
        json_data['client'], json_data['freelancer'], json_data.get('job_title', ''),
        json_data.get('description', ''), json_data.get('amount', 0),
        status=json_data['status'], rating=json_data.get('rating')
    )
    response = {'message': 'Contract status updated successfully'}
    return jsonify(response), 201


# Connect new nodes
@app.route('/connect_node', methods=['POST'])
def connect_node():
    json_data = request.get_json(silent=True)
    nodes = json_data.get('nodes') if json_data else None
    if not nodes or not isinstance(nodes, list):
        return jsonify({'message': 'No node found'}), 400
    for node in nodes:
        if isinstance(node, str) and node.strip():
            blockchain.add_node(node)
    response = {'message': 'All the nodes are now connected.',
                'total_nodes': list(blockchain.nodes)}
    return jsonify(response), 201


# Replace chain with longest one
@app.route('/replace_chain', methods=['GET'])
def replace_chain():
    is_chain_replaced = blockchain.replace_chain()
    if is_chain_replaced:
        response = {'message': 'Chain was replaced.',
                    'new_chain': blockchain.chain}
    else:
        response = {'message': 'Chain is already the largest one.',
                    'actual_chain': blockchain.chain}
    return jsonify(response), 200


if __name__ == '__main__':
    port = 5000
    if len(sys.argv) > 1:
        try:
            port = int(sys.argv[1])
        except ValueError:
            pass
    app.run(host='0.0.0.0', port=port)
